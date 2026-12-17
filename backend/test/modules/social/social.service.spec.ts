import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  PostStatus,
  PostVisibility,
} from '../../../src/modules/social/schemas/post.schema';
import { SocialService } from '../../../src/modules/social/social.service';

describe('SocialService cursor handling', () => {
  const posts = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateOne: jest.fn(),
  };
  const comments = {};
  const reactions = {};
  const service = new SocialService(
    posts as never,
    comments as never,
    reactions as never,
    {} as never,
    {} as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    ['malformed base64url', '!!!'],
    [
      'padded base64url',
      Buffer.from('2026-01-01T00:00:00.000Z|650000000000000000000000').toString(
        'base64',
      ),
    ],
    [
      'invalid timestamp',
      Buffer.from('not-a-date|650000000000000000000000').toString('base64url'),
    ],
    [
      'normalized timestamp',
      Buffer.from('2026-02-30T00:00:00.000Z|650000000000000000000000').toString(
        'base64url',
      ),
    ],
    [
      'invalid object id',
      Buffer.from('2026-01-01T00:00:00.000Z|not-an-object-id').toString(
        'base64url',
      ),
    ],
    [
      'extra cursor segments',
      Buffer.from(
        '2026-01-01T00:00:00.000Z|650000000000000000000000|extra',
      ).toString('base64url'),
    ],
  ])('rejects %s before querying MongoDB', async (_label, cursor) => {
    await expect(service.getPublicFeed({ cursor, limit: 20 })).rejects.toThrow(
      BadRequestException,
    );
    expect(posts.find).not.toHaveBeenCalled();
  });

  it('applies the descending keyset boundary and returns a canonical next cursor', async () => {
    const firstId = new Types.ObjectId('650000000000000000000001');
    const secondId = new Types.ObjectId('650000000000000000000002');
    const timestamp = new Date('2026-01-02T03:04:05.000Z');
    const sort = jest.fn().mockReturnThis();
    const limit = jest.fn().mockReturnThis();
    const exec = jest.fn().mockResolvedValue([
      {
        _id: firstId,
        authorId: new Types.ObjectId(),
        content: 'First',
        visibility: 'public',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        _id: secondId,
        authorId: new Types.ObjectId(),
        content: 'Second',
        visibility: 'public',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ]);
    posts.find.mockReturnValue({ sort, limit, exec });
    const cursor = Buffer.from(
      `${timestamp.toISOString()}|${secondId.toString()}`,
    ).toString('base64url');

    const result = await service.getPublicFeed({ cursor, limit: 1 });

    expect(posts.find).toHaveBeenCalledWith({
      status: 'published',
      visibility: 'public',
      $or: [
        { createdAt: { $lt: timestamp } },
        { createdAt: timestamp, _id: { $lt: secondId } },
      ],
    });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(limit).toHaveBeenCalledWith(2);
    expect(result.items).toHaveLength(1);
    expect(result.nextCursor).toBe(
      Buffer.from(`${timestamp.toISOString()}|${firstId.toString()}`).toString(
        'base64url',
      ),
    );
  });

  it('scopes post edits to the owning member and published content', async () => {
    const authorId = new Types.ObjectId();
    const postId = new Types.ObjectId();
    posts.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      service.updatePost(authorId.toString(), postId.toString(), {
        content: 'Updated text',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(posts.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: postId,
        authorId,
        status: PostStatus.Published,
      },
      { $set: { content: 'Updated text' } },
      { returnDocument: 'after', runValidators: true },
    );
  });

  it('does not expose a members-only post through the public read', async () => {
    const postId = new Types.ObjectId();
    posts.findOne.mockResolvedValue(null);

    await expect(service.getPublicPost(postId.toString())).rejects.toThrow(
      NotFoundException,
    );
    expect(posts.findOne).toHaveBeenCalledWith({
      _id: postId,
      status: PostStatus.Published,
      visibility: PostVisibility.Public,
    });
  });

  it('scopes post deletion to the owning member and published content', async () => {
    const authorId = new Types.ObjectId();
    const postId = new Types.ObjectId();
    posts.updateOne.mockResolvedValue({ matchedCount: 0 });

    await expect(
      service.deletePost(authorId.toString(), postId.toString()),
    ).rejects.toThrow(NotFoundException);

    expect(posts.updateOne).toHaveBeenCalledWith(
      {
        _id: postId,
        authorId,
        status: PostStatus.Published,
      },
      {
        $set: { status: PostStatus.Deleted, deletedAt: expect.any(Date) },
      },
    );
  });
});
