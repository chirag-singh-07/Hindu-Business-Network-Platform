import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Connection, Model, Types, ClientSession } from 'mongoose';
import { UserRole, UserStatus } from '../identity/schemas/user.schema';
import {
  AdminAuditLog,
  AdminAuditAction,
} from '../admin/schemas/admin-audit-log.schema';
import { oid, older, page } from './community.service';
import type { Block, Draft } from './community.schema';
import type { Campaign, Delivery } from './policy.schema';
import type {
  CampaignDecisionDto,
  CampaignDto,
  CampaignListDto,
  DeliveryEventDto,
} from './policy.dto';

const dayMs = 86_400_000;
const dailyLimit = 3;
type Row = Campaign & { _id: Types.ObjectId };
const transitions = {
  approve: ['pending', 'approved', AdminAuditAction.CampaignApproved],
  reject: ['pending', 'rejected', AdminAuditAction.CampaignRejected],
  pause: ['approved', 'paused', AdminAuditAction.CampaignPaused],
  resume: ['paused', 'approved', AdminAuditAction.CampaignResumed],
} as const;
function view(c: Row) {
  const now = new Date();
  const status =
    c.open && c.endsAt <= now
      ? 'completed'
      : c.status === 'approved'
        ? c.startsAt > now
          ? 'scheduled'
          : 'active'
        : c.status;
  return {
    id: String(c._id),
    draftId: String(c.draft),
    title: c.title,
    copy: c.copy,
    url: c.url,
    startsAt: c.startsAt,
    endsAt: c.endsAt,
    status,
    reason: c.reason,
    revision: c.revision,
    served: c.served,
    impressions: c.impressions,
    clicks: c.clicks,
  };
}
function destination(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BadRequestException('Invalid destination');
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
    /\.(local|internal|localhost)$/i.test(url.hostname)
  )
    throw new BadRequestException('Use an HTTPS website with a public domain');
  return url.href;
}
@Injectable()
export class PilotService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel('AdDraft') private readonly drafts: Model<Draft>,
    @InjectModel('PilotCampaign') private readonly campaigns: Model<Campaign>,
    @InjectModel('PilotDelivery') private readonly deliveries: Model<Delivery>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
    @InjectModel(AdminAuditLog.name)
    private readonly audit: Model<AdminAuditLog>,
  ) {}

  async submit(user: string, input: CampaignDto) {
    const owner = oid(user),
      draft = oid(input.draftId),
      clientId = input.clientId.toLowerCase();
    const startsAt = new Date(input.startsAt),
      endsAt = new Date(input.endsAt);
    const replay = (row: Row) => {
      if (
        !row.draft.equals(draft) ||
        +row.startsAt !== +startsAt ||
        +row.endsAt !== +endsAt
      )
        throw new ConflictException('Submission ID already used');
      return view(row);
    };
    const previous = await this.campaigns.findOne({ owner, clientId });
    if (previous) return replay(previous);
    const now = Date.now();
    if (
      !Number.isFinite(+startsAt) ||
      !Number.isFinite(+endsAt) ||
      +startsAt < now - 300_000 ||
      +startsAt > now + 30 * dayMs ||
      +endsAt <= Math.max(+startsAt, now) ||
      +endsAt - +startsAt > 7 * dayMs
    )
      throw new BadRequestException(
        'Start within 30 days and run for at most seven days',
      );
    const creative = await this.drafts.findOne({ _id: draft, owner });
    if (!creative) throw new NotFoundException('Draft unavailable');
    const url = destination(creative.url);
    await this.campaigns.updateOne(
      { owner, open: true, endsAt: { $lte: new Date() } },
      { $set: { open: false, status: 'completed' } },
    );
    try {
      return view(
        await this.campaigns.create({
          owner,
          draft,
          clientId,
          startsAt,
          endsAt,
          title: creative.title,
          copy: creative.copy,
          url,
          open: true,
          status: 'pending',
        }),
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const saved = await this.campaigns.findOne({ owner, clientId });
      if (saved) return replay(saved);
      throw new ConflictException('Only one open campaign per advertiser');
    }
  }

  async list(q: CampaignListDto, user?: string) {
    const rows = await this.campaigns
      .find({
        ...older(q),
        ...(user ? { owner: oid(user) } : {}),
        ...(q.status ? { status: q.status, endsAt: { $gt: new Date() } } : {}),
      })
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, view);
  }

  async cancel(user: string, id: string) {
    const key = { _id: oid(id), owner: oid(user) };
    const row =
      (await this.campaigns.findOneAndUpdate(
        { ...key, open: true, endsAt: { $gt: new Date() } },
        { $set: { status: 'cancelled', open: false }, $inc: { revision: 1 } },
        { returnDocument: 'after' },
      )) ?? (await this.campaigns.findOne({ ...key, status: 'cancelled' }));
    if (!row) throw new NotFoundException('Open campaign unavailable');
    return view(row);
  }

  async decide(actor: string, id: string, input: CampaignDecisionDto) {
    const [from, status, action] = transitions[input.action];
    const reason = input.reason.trim();
    return this.db.transaction(async (session) => {
      const row = await this.campaigns.findOneAndUpdate(
        {
          _id: oid(id),
          open: true,
          status: from,
          revision: input.revision,
          endsAt: { $gt: new Date() },
        },
        {
          $set: { status, reason, open: status !== 'rejected' },
          $inc: { revision: 1 },
        },
        { session, returnDocument: 'after', runValidators: true },
      );
      if (!row)
        throw new ConflictException(
          'Campaign unavailable or changed. Refresh the queue.',
        );
      await this.audit.create(
        [
          {
            actorId: oid(actor),
            targetId: row._id,
            subjectId: row.owner,
            action,
            reason,
          },
        ],
        { session },
      );
      return view(row);
    });
  }

  private async eligible(
    viewer: Types.ObjectId,
    session: ClientSession,
    now: Date,
    exclude: Types.ObjectId[],
    campaign?: Types.ObjectId,
  ) {
    const [row] = await this.campaigns
      .aggregate<Row>([
        {
          $match: {
            ...(campaign ? { _id: campaign } : {}),
            open: true,
            status: 'approved',
            startsAt: { $lte: now },
            endsAt: { $gt: now },
            owner: { $nin: [viewer, ...exclude] },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'owner',
            foreignField: '_id',
            pipeline: [
              { $match: { role: UserRole.Member, status: UserStatus.Active } },
              { $project: { _id: 1 } },
            ],
            as: 'active',
          },
        },
        { $match: { 'active.0': { $exists: true } } },
        {
          $lookup: {
            from: this.blocks.collection.name,
            let: { advertiser: '$owner' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $or: [
                      {
                        $and: [
                          { $eq: ['$owner', viewer] },
                          { $eq: ['$peer', '$$advertiser'] },
                        ],
                      },
                      {
                        $and: [
                          { $eq: ['$peer', viewer] },
                          { $eq: ['$owner', '$$advertiser'] },
                        ],
                      },
                    ],
                  },
                },
              },
              { $limit: 1 },
            ],
            as: 'blocked',
          },
        },
        { $match: { 'blocked.0': { $exists: false } } },
        { $sort: { served: 1, _id: 1 } },
        { $limit: 1 },
      ])
      .session(session);
    return row;
  }

  async serve(user: string) {
    const viewer = oid(user);
    try {
      return await this.db.transaction(async (session) => {
        const now = new Date(),
          day = now.toISOString().slice(0, 10);
        const seen = await this.deliveries
          .find({ viewer, day })
          .select('owner slot')
          .session(session);
        if (seen.length >= dailyLimit) return { ad: null };
        const row = await this.eligible(
          viewer,
          session,
          now,
          seen.map((d) => d.owner),
        );
        if (!row) return { ad: null };
        const slot = [1, 2, 3].find((s) => !seen.some((d) => d.slot === s));
        const [delivery] = await this.deliveries.create(
          [
            {
              viewer,
              day,
              owner: row.owner,
              campaign: row._id,
              slot,
              expiresAt: new Date(+now + 2 * dayMs),
            },
          ],
          { session },
        );
        await this.campaigns.updateOne(
          { _id: row._id },
          { $inc: { served: 1 } },
          { session },
        );
        return {
          ad: {
            label: 'Sponsored',
            deliveryId: String(delivery!._id),
            title: row.title,
            copy: row.copy,
            url: row.url,
            expiresAt: new Date(Math.min(+row.endsAt, +now + 30 * 60_000)),
          },
        };
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return { ad: null };
      throw error;
    }
  }

  async record(user: string, id: string, { event }: DeliveryEventDto) {
    const viewer = oid(user);
    return this.db.transaction(async (session) => {
      const now = new Date();
      const receipt = await this.deliveries
        .findOne({
          _id: oid(id),
          viewer,
          createdAt: { $gt: new Date(+now - 30 * 60_000) },
        })
        .session(session);
      if (!receipt) throw new NotFoundException();
      const click = event === 'click';
      if (click && !receipt.impressedAt)
        throw new ConflictException('Record an impression first');
      if (click ? receipt.clickedAt : receipt.impressedAt)
        return { recorded: false };
      const campaign = await this.eligible(
        viewer,
        session,
        now,
        [],
        receipt.campaign,
      );
      if (!campaign) throw new NotFoundException();
      if (click) receipt.clickedAt = now;
      else receipt.impressedAt = now;
      await receipt.save({ session });
      await this.campaigns.updateOne(
        { _id: campaign._id },
        { $inc: click ? { clicks: 1 } : { impressions: 1 } },
        { session },
      );
      return { recorded: true };
    });
  }
}
