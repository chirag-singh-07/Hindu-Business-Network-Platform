import { Schema } from 'mongoose';
import type { InferSchemaType } from 'mongoose';

const id = {
  type: Schema.Types.ObjectId,
  immutable: true,
  required: true,
} as const;
const text = { type: String, required: true, trim: true } as const;
const options = { timestamps: true, versionKey: false } as const;
const number = { type: Number, required: true } as const;

const ledger = new Schema(
  {
    owner: id,
    version: number,
    revision: number,
    profile: number,
    verification: number,
    reviews: number,
    delta: number,
    total: number,
  },
  { ...options, collection: 'reputation_ledger' },
);
ledger.index({ owner: 1, revision: -1 }, { unique: true });
ledger.index({ owner: 1, _id: -1 });
export type Ledger = InferSchemaType<typeof ledger>;

const campaign = new Schema(
  {
    owner: id,
    draft: id,
    clientId: { ...text, immutable: true },
    title: { ...text, immutable: true, maxlength: 100 },
    copy: { ...text, immutable: true, maxlength: 500 },
    url: { ...text, immutable: true, maxlength: 2048 },
    startsAt: { type: Date, required: true, immutable: true },
    endsAt: { type: Date, required: true, immutable: true },
    status: {
      ...text,
      enum: [
        'pending',
        'approved',
        'paused',
        'cancelled',
        'rejected',
        'completed',
      ],
    },
    open: { type: Boolean, required: true },
    reason: { type: String, default: '', maxlength: 500 },
    revision: { type: Number, default: 1 },
    served: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
  },
  { ...options, collection: 'pilot_campaigns' },
);
campaign.index({ owner: 1, clientId: 1 }, { unique: true });
campaign.index(
  { owner: 1 },
  { unique: true, partialFilterExpression: { open: true } },
);
campaign.index({ owner: 1, _id: -1 });
campaign.index({ status: 1, _id: -1 });
campaign.index({ status: 1, endsAt: 1, startsAt: 1 });
export type Campaign = InferSchemaType<typeof campaign>;

const delivery = new Schema(
  {
    owner: id,
    viewer: id,
    campaign: id,
    day: text,
    slot: number,
    impressedAt: Date,
    clickedAt: Date,
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { ...options, collection: 'pilot_deliveries' },
);
delivery.index({ viewer: 1, day: 1, slot: 1 }, { unique: true });
delivery.index({ viewer: 1, day: 1, owner: 1 }, { unique: true });
delivery.index({ owner: 1 });
export type Delivery = InferSchemaType<typeof delivery>;
export const policyModels = [
  { name: 'ReputationEntry', schema: ledger },
  { name: 'PilotCampaign', schema: campaign },
  { name: 'PilotDelivery', schema: delivery },
];
