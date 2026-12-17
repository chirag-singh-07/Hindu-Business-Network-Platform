import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Types } from "mongoose";
import {
  UserRole,
  UserStatus,
} from "../../../src/modules/identity/schemas/user.schema";
import { MemberProfileVisibility } from "../../../src/modules/members/schemas/member-profile.schema";
import { ConnectionRequestDirection } from "../../../src/modules/connections/dto/connection.dto";
import { ConnectionsService } from "../../../src/modules/connections/connections.service";
import { ConnectionStatus } from "../../../src/modules/connections/schemas/connection.schema";

describe("ConnectionsService authorization and pagination", () => {
  const connections = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    create: jest.fn(),
  };
  const profiles = { exists: jest.fn() };
  const users = { exists: jest.fn() };
  const service = new ConnectionsService(
    connections as never,
    profiles as never,
    users as never,
  );
  const memberId = new Types.ObjectId("650000000000000000000001");
  const otherId = new Types.ObjectId("650000000000000000000002");
  const connectionId = new Types.ObjectId("650000000000000000000003");

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    ["invalid base64url", "!!!"],
    [
      "padded base64",
      Buffer.from("2026-01-01T00:00:00.000Z|650000000000000000000000").toString(
        "base64",
      ),
    ],
    [
      "invalid timestamp",
      Buffer.from("not-a-date|650000000000000000000000").toString("base64url"),
    ],
    [
      "normalized timestamp",
      Buffer.from("2026-02-30T00:00:00.000Z|650000000000000000000000").toString(
        "base64url",
      ),
    ],
    [
      "invalid ObjectId",
      Buffer.from("2026-01-01T00:00:00.000Z|invalid-id").toString("base64url"),
    ],
    [
      "extra cursor segment",
      Buffer.from(
        "2026-01-01T00:00:00.000Z|650000000000000000000000|extra",
      ).toString("base64url"),
    ],
  ])("rejects %s before querying connections", async (_label, cursor) => {
    await expect(
      service.listConnections(memberId.toString(), { limit: 20, cursor }),
    ).rejects.toThrow(BadRequestException);
    expect(connections.find).not.toHaveBeenCalled();
  });

  it("accepts only an incoming request involving the member", async () => {
    connections.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      service.acceptRequest(memberId.toString(), connectionId.toString()),
    ).rejects.toThrow(NotFoundException);

    expect(connections.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: connectionId,
        $or: [{ memberAId: memberId }, { memberBId: memberId }],
        status: ConnectionStatus.Pending,
        requestedById: { $ne: memberId },
      },
      {
        $set: {
          status: ConnectionStatus.Accepted,
          respondedAt: expect.any(Date),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );
  });

  it("limits request withdrawal to the requester who is a pair participant", async () => {
    connections.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      service.withdrawRequest(memberId.toString(), connectionId.toString()),
    ).rejects.toThrow(NotFoundException);

    expect(connections.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: connectionId,
        $or: [{ memberAId: memberId }, { memberBId: memberId }],
        requestedById: memberId,
        status: ConnectionStatus.Pending,
      },
      {
        $set: {
          status: ConnectionStatus.Withdrawn,
          respondedAt: expect.any(Date),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );
  });

  it("reuses the request cursor contract for incoming pages", async () => {
    const timestamp = new Date("2026-01-02T03:04:05.000Z");
    const cursorId = new Types.ObjectId("650000000000000000000004");
    const find = jest.fn();
    const sort = jest.fn().mockReturnThis();
    const limit = jest.fn().mockResolvedValue([]);
    find.mockReturnValue({ sort, limit });
    connections.find.mockImplementation(find);
    const cursor = Buffer.from(
      `${timestamp.toISOString()}|${cursorId.toString()}`,
    ).toString("base64url");

    const result = await service.listRequests(memberId.toString(), {
      direction: ConnectionRequestDirection.Incoming,
      limit: 20,
      cursor,
    });

    expect(connections.find).toHaveBeenCalledWith({
      $and: [
        {
          $and: [
            { $or: [{ memberAId: memberId }, { memberBId: memberId }] },
            { requestedById: { $ne: memberId } },
            { status: ConnectionStatus.Pending },
          ],
        },
        {
          $or: [
            { requestedAt: { $lt: timestamp } },
            { requestedAt: timestamp, _id: { $lt: cursorId } },
          ],
        },
      ],
    });
    expect(sort).toHaveBeenCalledWith({ requestedAt: -1, _id: -1 });
    expect(limit).toHaveBeenCalledWith(21);
    expect(result).toEqual({ items: [], nextCursor: null });
  });

  it("requires an active visible target member before creating a request", async () => {
    profiles.exists.mockResolvedValue(true);
    users.exists.mockResolvedValue(null);

    await expect(
      service.createRequest(memberId.toString(), {
        targetUserId: otherId.toString(),
      }),
    ).rejects.toThrow(NotFoundException);

    expect(profiles.exists).toHaveBeenCalledWith({
      userId: otherId,
      visibility: MemberProfileVisibility.Members,
    });
    expect(users.exists).toHaveBeenCalledWith({
      _id: otherId,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
    expect(connections.findOne).not.toHaveBeenCalled();
  });
});
