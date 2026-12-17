import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Block } from '../community/community.schema';
import { InjectModel } from "@nestjs/mongoose";
import { Types } from "mongoose";
import type { Model, QueryFilter } from "mongoose";
import type {
  ConnectionQueryDto,
  ConnectionRequestDirection,
  ConnectionRequestQueryDto,
  CreateConnectionRequestDto,
} from "./dto/connection.dto";
import { User, UserRole, UserStatus } from "../identity/schemas/user.schema";
import {
  MemberProfile,
  MemberProfileVisibility,
} from "../members/schemas/member-profile.schema";
import { Connection, ConnectionStatus } from "./schemas/connection.schema";

type ConnectionFilter = QueryFilter<Connection>;
type Cursor = { date: Date; id: Types.ObjectId };
type Page<T> = { items: T[]; nextCursor: string | null };
type ConnectionView = {
  id: string;
  otherMemberId: string;
  requestedById: string;
  status: ConnectionStatus;
  requestedAt: Date;
  respondedAt: Date | null;
  updatedAt: Date;
};

@Injectable()
export class ConnectionsService {
  constructor(
    @InjectModel(Connection.name)
    private readonly connections: Model<Connection>,
    @InjectModel(MemberProfile.name)
    private readonly profiles: Model<MemberProfile>,
    @InjectModel(User.name)
    private readonly users: Model<User>,
    @InjectModel('MemberBlock') private readonly blocks?:Model<Block>,
  ) {}

  async createRequest(
    requesterId: string,
    input: CreateConnectionRequestDto,
  ): Promise<ConnectionView> {
    const requester = this.toObjectId(requesterId);
    const target = this.toObjectId(input.targetUserId);
    if (requester.equals(target)) {
      throw new BadRequestException("You cannot connect with yourself");
    }

    const [requesterProfile, targetProfile, targetUser] = await Promise.all([
      this.profiles.exists({ userId: requester }),
      this.profiles.exists({
        userId: target,
        visibility: MemberProfileVisibility.Members,
      }),
      this.users.exists({
        _id: target,
        role: UserRole.Member,
        status: UserStatus.Active,
      }),
    ]);
    if (!requesterProfile) {
      throw new ConflictException("Create a member profile before connecting");
    }
    if (!targetProfile || !targetUser || await this.blocks?.exists({$or:[{owner:requester,peer:target},{owner:target,peer:requester}]})) {
      throw new NotFoundException("Member not found");
    }

    const pair = this.canonicalPair(requester, target);
    const existing = await this.connections.findOne(pair);
    if (existing) {
      if (
        existing.status === ConnectionStatus.Pending ||
        existing.status === ConnectionStatus.Accepted
      ) {
        throw new ConflictException("A connection request already exists");
      }
      const reopened = await this.connections.findOneAndUpdate(
        { ...pair, status: existing.status },
        {
          $set: {
            requestedById: requester,
            status: ConnectionStatus.Pending,
            requestedAt: new Date(),
            respondedAt: null,
          },
        },
        { returnDocument: 'after', runValidators: true },
      );
      if (!reopened) throw new ConflictException("Connection state changed");
      return this.toView(reopened, requester);
    }

    try {
      const connection = await this.connections.create({
        ...pair,
        requestedById: requester,
        status: ConnectionStatus.Pending,
      });
      return this.toView(connection, requester);
    } catch (error) {
      if (this.isDuplicateKey(error)) {
        throw new ConflictException("A connection request already exists");
      }
      throw error;
    }
  }

  async listConnections(
    memberId: string,
    query: ConnectionQueryDto,
  ): Promise<Page<ConnectionView>> {
    const member = this.toObjectId(memberId);
    const cursor = this.parseCursor(query.cursor);
    const filter = this.withCursor(
      {
        status: ConnectionStatus.Accepted,
        $or: [{ memberAId: member }, { memberBId: member }],
      },
      cursor,
      "updatedAt",
    );
    const rows = await this.connections
      .find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(query.limit + 1);
    const hasMore = rows.length > query.limit;
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => this.toView(row, member)),
      nextCursor:
        hasMore && last ? this.encodeCursor(last.updatedAt, last._id) : null,
    };
  }

  async listRequests(
    memberId: string,
    query: ConnectionRequestQueryDto,
  ): Promise<Page<ConnectionView>> {
    const member = this.toObjectId(memberId);
    const direction = query.direction as ConnectionRequestDirection;
    const requestDirectionFilter: ConnectionFilter =
      direction === "outgoing"
        ? { requestedById: member }
        : { requestedById: { $ne: member } };
    const filter = this.withCursor(
      {
        $and: [
          { $or: [{ memberAId: member }, { memberBId: member }] },
          requestDirectionFilter,
          { status: ConnectionStatus.Pending },
        ],
      },
      this.parseCursor(query.cursor),
      "requestedAt",
    );
    const rows = await this.connections
      .find(filter)
      .sort({ requestedAt: -1, _id: -1 })
      .limit(query.limit + 1);
    const hasMore = rows.length > query.limit;
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return {
      items: items.map((row) => this.toView(row, member)),
      nextCursor:
        hasMore && last ? this.encodeCursor(last.requestedAt, last._id) : null,
    };
  }

  async acceptRequest(memberId: string, connectionId: string) {
    const member = this.toObjectId(memberId);
    const connection = await this.connections.findOneAndUpdate(
      {
        _id: this.toObjectId(connectionId),
        $or: [{ memberAId: member }, { memberBId: member }],
        status: ConnectionStatus.Pending,
        requestedById: { $ne: member },
      },
      { $set: { status: ConnectionStatus.Accepted, respondedAt: new Date() } },
      { returnDocument: 'after', runValidators: true },
    );
    if (connection) return this.toView(connection, member);
    throw new NotFoundException("Incoming connection request not found");
  }

  async rejectRequest(memberId: string, connectionId: string) {
    const member = this.toObjectId(memberId);
    const connection = await this.connections.findOneAndUpdate(
      {
        _id: this.toObjectId(connectionId),
        $or: [{ memberAId: member }, { memberBId: member }],
        status: ConnectionStatus.Pending,
        requestedById: { $ne: member },
      },
      { $set: { status: ConnectionStatus.Rejected, respondedAt: new Date() } },
      { returnDocument: 'after', runValidators: true },
    );
    if (connection) return this.toView(connection, member);
    throw new NotFoundException("Incoming connection request not found");
  }

  async withdrawRequest(memberId: string, connectionId: string) {
    const member = this.toObjectId(memberId);
    const connection = await this.connections.findOneAndUpdate(
      {
        _id: this.toObjectId(connectionId),
        $or: [{ memberAId: member }, { memberBId: member }],
        requestedById: member,
        status: ConnectionStatus.Pending,
      },
      { $set: { status: ConnectionStatus.Withdrawn, respondedAt: new Date() } },
      { returnDocument: 'after', runValidators: true },
    );
    if (connection) return this.toView(connection, member);
    throw new NotFoundException("Outgoing connection request not found");
  }

  async removeConnection(memberId: string, connectionId: string) {
    const member = this.toObjectId(memberId);
    const connection = await this.connections.findOneAndUpdate(
      {
        _id: this.toObjectId(connectionId),
        $or: [{ memberAId: member }, { memberBId: member }],
        status: ConnectionStatus.Accepted,
      },
      { $set: { status: ConnectionStatus.Removed, respondedAt: new Date() } },
      { returnDocument: 'after', runValidators: true },
    );
    if (connection) return this.toView(connection, member);
    throw new NotFoundException("Connection not found");
  }

  private toView(
    connection: Connection,
    member: Types.ObjectId,
  ): ConnectionView {
    const otherMemberId = connection.memberAId.equals(member)
      ? connection.memberBId
      : connection.memberAId;
    return {
      id: connection._id.toString(),
      otherMemberId: otherMemberId.toString(),
      requestedById: connection.requestedById.toString(),
      status: connection.status,
      requestedAt: connection.requestedAt,
      respondedAt: connection.respondedAt,
      updatedAt: connection.updatedAt,
    };
  }

  private canonicalPair(
    first: Types.ObjectId,
    second: Types.ObjectId,
  ): Pick<Connection, "memberAId" | "memberBId"> {
    return first.toString() < second.toString()
      ? { memberAId: first, memberBId: second }
      : { memberAId: second, memberBId: first };
  }

  private withCursor(
    filter: ConnectionFilter,
    cursor: Cursor | null,
    field: "updatedAt" | "requestedAt",
  ): ConnectionFilter {
    if (!cursor) return filter;
    return {
      $and: [
        filter,
        {
          $or: [
            { [field]: { $lt: cursor.date } },
            { [field]: cursor.date, _id: { $lt: cursor.id } },
          ],
        },
      ],
    };
  }

  private encodeCursor(date: Date, id: Types.ObjectId): string {
    return Buffer.from(`${date.toISOString()}|${id.toString()}`).toString(
      "base64url",
    );
  }

  private parseCursor(value?: string): Cursor | null {
    if (!value) return null;
    try {
      if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid cursor");
      const decoded = Buffer.from(value, "base64url").toString("utf8");
      if (Buffer.from(decoded, "utf8").toString("base64url") !== value) {
        throw new Error("Non-canonical cursor");
      }
      const [dateValue, idValue, extra] = decoded.split("|");
      if (!dateValue || !idValue || extra !== undefined) {
        throw new Error("Invalid cursor");
      }
      const date = new Date(dateValue);
      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString() !== dateValue ||
        !/^[0-9a-fA-F]{24}$/.test(idValue)
      ) {
        throw new Error("Invalid cursor");
      }
      return { date, id: new Types.ObjectId(idValue) };
    } catch {
      throw new BadRequestException("Invalid pagination cursor");
    }
  }

  private toObjectId(value: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException("Invalid member or connection ID");
    }
    return new Types.ObjectId(value);
  }

  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    );
  }
}
