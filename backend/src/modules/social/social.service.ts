import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { UserRole, UserStatus } from '../identity/schemas/user.schema';
import {
  MemberProfile,
  MemberProfileVisibility,
} from '../members/schemas/member-profile.schema';
import type { Model, QueryFilter, PipelineStage } from 'mongoose';
import type {
  CreatePostCommentDto,
  CreatePostDto,
  FeedQueryDto,
  UpdatePostCommentDto,
  UpdatePostDto,
} from './dto/post.dto';
import { PostComment } from './schemas/post-comment.schema';
import { PostReaction } from './schemas/post-reaction.schema';
import { Post, PostStatus, PostVisibility } from './schemas/post.schema';
import type { SavedPost } from './schemas/saved-post.schema';

import { savePhoto, removePhoto, readPhoto, type Photo } from './post-image';

type PostView = {
  image?: Post['image'];
  id: string;
  authorId: string;
  staffAuthored?: boolean;
  content: string;
  visibility: PostVisibility;
  createdAt: Date;
  updatedAt: Date;
};

type CommentView = {
  id: string;
  postId: string;
  authorId: string;
  staffAuthored?: boolean;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

type Page<T> = { items: T[]; nextCursor: string | null };
type ParsedCursor = { createdAt: Date; id: Types.ObjectId };
type PostFilter = QueryFilter<Post>;
type CommentFilter = QueryFilter<PostComment>;

@Injectable()
export class SocialService {
  constructor(
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(PostComment.name)
    private readonly comments: Model<PostComment>,
    @InjectModel(PostReaction.name)
    private readonly reactions: Model<PostReaction>,
    @InjectModel(MemberProfile.name)
    private readonly profiles: Model<MemberProfile>,
    @InjectModel('SavedPost') private readonly bookmarks: Model<SavedPost>,
  ) {}

  async createPost(
    authorId: string,
    input: CreatePostDto,
    photo?: Photo,
  ): Promise<PostView> {
    const owner = this.toObjectId(authorId);
    if (!input.content.trim())
      throw new BadRequestException('Add a caption or post text.');
    const _id = new Types.ObjectId();
    const image = photo ? await savePhoto(_id, photo) : undefined;
    try {
      const post = await this.posts.create({
        _id,
        authorId: owner,
        content: input.content,
        visibility: input.visibility ?? PostVisibility.Public,
        ...(image ? { image } : {}),
      });
      return this.toPostView(post);
    } catch (e) {
      if (image) await removePhoto(_id);
      throw e;
    }
  }
  async photo(id: string, publicOnly: boolean) {
    const _id = this.toObjectId(id);
    const exists = await this.posts.exists({
      _id,
      status: PostStatus.Published,
      'image.width': { $gt: 0 },
      ...(publicOnly ? { visibility: PostVisibility.Public } : {}),
    });
    if (!exists) throw new NotFoundException('Image unavailable');
    return readPhoto(_id);
  }

  async getPublicFeed(query: FeedQueryDto): Promise<Page<PostView>> {
    return this.getPostPage(
      { status: PostStatus.Published, visibility: PostVisibility.Public },
      query,
    );
  }

  // Use the same profile, account and block checks for bylines and likes.
  private visibleProfiles(viewer: Types.ObjectId): PipelineStage[] {
    return [
      { $match: { visibility: MemberProfileVisibility.Members } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          pipeline: [
            { $match: { role: UserRole.Member, status: UserStatus.Active } },
            { $project: { _id: 1 } },
          ],
          as: 'account',
        },
      },
      { $match: { 'account.0': { $exists: true } } },
      {
        $lookup: {
          from: 'member_blocks',
          let: { other: '$userId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    {
                      $and: [
                        { $eq: ['$owner', viewer] },
                        { $eq: ['$peer', '$$other'] },
                      ],
                    },
                    {
                      $and: [
                        { $eq: ['$peer', viewer] },
                        { $eq: ['$owner', '$$other'] },
                      ],
                    },
                  ],
                },
              },
            },
            { $limit: 1 },
            { $project: { _id: 1 } },
          ],
          as: 'blocked',
        },
      },
      { $match: { 'blocked.0': { $exists: false } } },
      { $project: { displayName: 1, userId: 1, createdAt: 1 } },
    ];
  }

  private async bylines(
    items: { authorId: string; staffAuthored?: boolean }[],
    viewer: Types.ObjectId,
  ) {
    const ids = [
      ...new Set(
        items
          .filter((p) => !p.staffAuthored && p.authorId !== String(viewer))
          .map((p) => p.authorId),
      ),
    ];
    if (!ids.length) return new Map<string, string>();
    const rows = await this.profiles.aggregate<{
      userId: Types.ObjectId;
      displayName: string;
    }>([
      { $match: { userId: { $in: ids.map((id) => this.toObjectId(id)) } } },
      ...this.visibleProfiles(viewer),
    ]);
    return new Map(rows.map((p) => [String(p.userId), p.displayName]));
  }

  async listLikes(postId: string, viewer: string, query: FeedQueryDto) {
    const post = this.toObjectId(postId),
      me = this.toObjectId(viewer);
    await this.requirePublishedPost(post);
    const cursor = this.parseCursor(query.cursor);
    const limit = query.limit ?? 20;
    const rows = await this.reactions.aggregate<{
      _id: Types.ObjectId;
      createdAt: Date;
      userId: Types.ObjectId;
      displayName: string;
    }>([
      {
        $match: {
          postId: post,
          ...(cursor
            ? {
                $or: [
                  { createdAt: { $lt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
                ],
              }
            : {}),
        },
      },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $lookup: {
          from: this.profiles.collection.name,
          localField: 'userId',
          foreignField: 'userId',
          as: 'profile',
        },
      },
      { $unwind: '$profile' },
      {
        $project: {
          userId: 1,
          createdAt: 1,
          visibility: '$profile.visibility',
          displayName: '$profile.displayName',
        },
      },
      ...this.visibleProfiles(me),
      { $limit: limit + 1 },
    ]);
    return this.makePage(rows, limit, (r) => ({
      userId: String(r.userId),
      displayName: r.displayName,
    }));
  }

  async getMemberFeed(query: FeedQueryDto, viewer: string) {
    const feed = await this.getPostPage(
      { status: PostStatus.Published },
      query,
    );
    return { ...feed, items: await this.engagement(feed.items, viewer) };
  }

  async authorFeed(viewer: string, author: string, q: FeedQueryDto) {
    const me = this.toObjectId(viewer);
    const authorId = author === 'me' ? me : this.toObjectId(author);
    if (!me.equals(authorId)) {
      const visible = await this.profiles.aggregate([
        { $match: { userId: authorId } },
        ...this.visibleProfiles(me),
        { $limit: 1 },
      ]);
      if (!visible.length) throw new NotFoundException('Member unavailable');
    }
    const filter = {
      authorId,
      status: PostStatus.Published,
      staffAuthored: { $ne: true },
    };
    const [feed, total] = await Promise.all([
      this.getPostPage(filter, q),
      this.posts.countDocuments(filter),
    ]);
    return { ...feed, total, items: await this.engagement(feed.items, viewer) };
  }

  async bookmark(viewer: string, id: string, saved: boolean) {
    const key = {
      userId: this.toObjectId(viewer),
      postId: this.toObjectId(id),
    };
    if (saved) {
      await this.requirePublishedPost(key.postId);
      await this.bookmarks.updateOne(
        key,
        { $setOnInsert: key },
        { upsert: true },
      );
    } else await this.bookmarks.deleteOne(key);
    return { saved };
  }

  async saved(viewer: string, q: FeedQueryDto) {
    const cursor = this.parseCursor(q.cursor);
    const limit = q.limit ?? 20;
    const rows = await this.bookmarks.aggregate<{
      _id: Types.ObjectId;
      createdAt: Date;
      post: Post;
    }>([
      {
        $match: {
          userId: this.toObjectId(viewer),
          ...(cursor
            ? {
                $or: [
                  { createdAt: { $lt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
                ],
              }
            : {}),
        },
      },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $lookup: {
          from: this.posts.collection.name,
          localField: 'postId',
          foreignField: '_id',
          pipeline: [{ $match: { status: PostStatus.Published } }],
          as: 'post',
        },
      },
      { $unwind: '$post' },
      { $limit: limit + 1 },
    ]);
    const feed = this.makePage(rows, limit, (r) => this.toPostView(r.post));
    return { ...feed, items: await this.engagement(feed.items, viewer) };
  }

  private async engagement(items: PostView[], viewer?: string) {
    const ids = items.map((p) => this.toObjectId(p.id));
    const match = { postId: { $in: ids } };
    type Stats = { _id: Types.ObjectId; count: number };
    const me = viewer ? this.toObjectId(viewer) : null;
    const [names, saved, likes, replies] = await Promise.all([
      me ? this.bylines(items, me) : new Map<string, string>(),
      me ? this.bookmarks.distinct('postId', { ...match, userId: me }) : [],
      this.reactions.aggregate<Stats & { liked: number }>([
        { $match: match },
        {
          $group: {
            _id: '$postId',
            count: { $sum: 1 },
            liked: { $max: { $cond: [{ $eq: ['$userId', me] }, 1, 0] } },
          },
        },
      ]),
      this.comments.aggregate<Stats>([
        { $match: { ...match, status: PostStatus.Published } },
        { $group: { _id: '$postId', count: { $sum: 1 } } },
      ]),
    ]);
    return items.map((p) => {
      const reaction = likes.find((l) => String(l._id) === p.id);
      return {
        ...p,
        ...(me
          ? {
              authorName: names.get(p.authorId),
              liked: !!reaction?.liked,
              saved: saved.some((id) => id.equals(p.id)),
            }
          : {}),
        likes: reaction?.count ?? 0,
        comments: replies.find((c) => String(c._id) === p.id)?.count ?? 0,
      };
    });
  }

  async getPublicPost(postId: string) {
    const post = await this.posts.findOne({
      _id: this.toObjectId(postId),
      status: PostStatus.Published,
      visibility: PostVisibility.Public,
    });
    if (!post) throw new NotFoundException('Post not found');
    return (await this.engagement([this.toPostView(post)]))[0]!;
  }

  async getMemberPost(postId: string, viewer: string) {
    const post = await this.posts.findOne({
      _id: this.toObjectId(postId),
      status: PostStatus.Published,
    });
    if (!post) throw new NotFoundException('Post not found');
    return (await this.engagement([this.toPostView(post)], viewer))[0]!;
  }

  async updatePost(
    authorId: string,
    postId: string,
    input: UpdatePostDto,
  ): Promise<PostView> {
    const post = await this.posts.findOneAndUpdate(
      {
        _id: this.toObjectId(postId),
        authorId: this.toObjectId(authorId),
        status: PostStatus.Published,
      },
      { $set: { ...input } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!post) throw new NotFoundException('Post not found');
    return this.toPostView(post);
  }

  async deletePost(
    authorId: string,
    postId: string,
  ): Promise<{ deleted: true }> {
    const result = await this.posts.updateOne(
      {
        _id: this.toObjectId(postId),
        authorId: this.toObjectId(authorId),
        status: PostStatus.Published,
      },
      { $set: { status: PostStatus.Deleted, deletedAt: new Date() } },
    );
    if (result.matchedCount === 0)
      throw new NotFoundException('Post not found');
    await removePhoto(this.toObjectId(postId));
    await this.bookmarks.deleteMany({ postId: this.toObjectId(postId) });
    return { deleted: true };
  }

  async getPublicComments(
    postId: string,
    query: FeedQueryDto,
  ): Promise<Page<CommentView>> {
    const id = this.toObjectId(postId);
    await this.requirePublicPost(id);
    return this.getCommentPage(id, query);
  }

  async getMemberComments(postId: string, query: FeedQueryDto, viewer: string) {
    const id = this.toObjectId(postId);
    await this.requirePublishedPost(id);
    const page = await this.getCommentPage(id, query);
    const names = await this.bylines(page.items, this.toObjectId(viewer));
    return {
      ...page,
      items: page.items.map((c) => ({
        ...c,
        authorName: names.get(c.authorId),
      })),
    };
  }

  async createComment(
    authorId: string,
    postId: string,
    input: CreatePostCommentDto,
  ): Promise<CommentView> {
    const id = this.toObjectId(postId);
    await this.requirePublishedPost(id);
    const comment = await this.comments.create({
      postId: id,
      authorId: this.toObjectId(authorId),
      content: input.content,
    });
    return this.toCommentView(comment);
  }

  async updateComment(
    authorId: string,
    commentId: string,
    input: UpdatePostCommentDto,
  ): Promise<CommentView> {
    const comment = await this.comments.findOneAndUpdate(
      {
        _id: this.toObjectId(commentId),
        authorId: this.toObjectId(authorId),
        status: PostStatus.Published,
      },
      { $set: { ...input } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!comment) throw new NotFoundException('Comment not found');
    return this.toCommentView(comment);
  }

  async deleteComment(
    authorId: string,
    commentId: string,
  ): Promise<{ deleted: true }> {
    const result = await this.comments.updateOne(
      {
        _id: this.toObjectId(commentId),
        authorId: this.toObjectId(authorId),
        status: PostStatus.Published,
      },
      { $set: { status: PostStatus.Deleted, deletedAt: new Date() } },
    );
    if (result.matchedCount === 0)
      throw new NotFoundException('Comment not found');
    return { deleted: true };
  }

  async likePost(userId: string, postId: string): Promise<{ liked: true }> {
    const id = this.toObjectId(postId);
    await this.requirePublishedPost(id);
    const filter = { postId: id, userId: this.toObjectId(userId) };
    try {
      await this.reactions.updateOne(
        filter,
        { $setOnInsert: filter },
        { upsert: true },
      );
    } catch (error) {
      if (!this.isDuplicateKey(error)) throw error;
      const existing = await this.reactions.exists(filter);
      if (!existing) throw new ConflictException('Could not add post reaction');
    }
    return { liked: true };
  }

  async unlikePost(userId: string, postId: string): Promise<{ liked: false }> {
    const id = this.toObjectId(postId);
    await this.requirePublishedPost(id);
    await this.reactions.deleteOne({
      postId: id,
      userId: this.toObjectId(userId),
    });
    return { liked: false };
  }

  private async getPostPage(
    baseFilter: PostFilter,
    query: FeedQueryDto,
  ): Promise<Page<PostView>> {
    const filter = { ...baseFilter } as PostFilter;
    const cursor = this.parseCursor(query.cursor);
    if (cursor) {
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
      ];
    }
    const limit = query.limit ?? 20;
    const rows = await this.posts
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .exec();
    return this.makePage(rows, limit, (row) => this.toPostView(row));
  }

  private async getCommentPage(
    postId: Types.ObjectId,
    query: FeedQueryDto,
  ): Promise<Page<CommentView>> {
    const filter: CommentFilter = {
      postId,
      status: PostStatus.Published,
    };
    const cursor = this.parseCursor(query.cursor);
    if (cursor) {
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
      ];
    }
    const limit = query.limit ?? 20;
    const rows = await this.comments
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .exec();
    return this.makePage(rows, limit, (row) => this.toCommentView(row));
  }

  private makePage<
    TDocument extends { _id: Types.ObjectId; createdAt: Date },
    TView,
  >(
    rows: TDocument[],
    limit: number,
    transform: (row: TDocument) => TView,
  ): Page<TView> {
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const last = pageRows.at(-1);
    return {
      items: pageRows.map(transform),
      nextCursor: hasMore && last ? this.encodeCursor(last) : null,
    };
  }

  private encodeCursor(row: { _id: Types.ObjectId; createdAt: Date }): string {
    return Buffer.from(
      `${row.createdAt.toISOString()}|${row._id.toString()}`,
    ).toString('base64url');
  }

  private parseCursor(cursor?: string): ParsedCursor | null {
    if (!cursor) return null;
    try {
      if (!/^[A-Za-z0-9_-]+$/.test(cursor)) {
        throw new Error('Invalid base64url cursor');
      }
      const decoded = Buffer.from(cursor, 'base64url').toString('utf8');
      if (Buffer.from(decoded, 'utf8').toString('base64url') !== cursor) {
        throw new Error('Non-canonical cursor');
      }
      const [dateString, id, extra] = decoded.split('|');
      if (!dateString || !id || extra !== undefined) {
        throw new Error('Invalid cursor');
      }
      const createdAt = new Date(dateString);
      if (
        !Number.isFinite(createdAt.getTime()) ||
        createdAt.toISOString() !== dateString ||
        !/^[0-9a-fA-F]{24}$/.test(id)
      ) {
        throw new Error('Invalid cursor');
      }
      return { createdAt, id: new Types.ObjectId(id) };
    } catch {
      throw new BadRequestException('Invalid pagination cursor');
    }
  }

  private async requirePublishedPost(id: Types.ObjectId): Promise<void> {
    const exists = await this.posts.exists({
      _id: id,
      status: PostStatus.Published,
    });
    if (!exists) throw new NotFoundException('Post not found');
  }

  private async requirePublicPost(id: Types.ObjectId): Promise<void> {
    const exists = await this.posts.exists({
      _id: id,
      status: PostStatus.Published,
      visibility: PostVisibility.Public,
    });
    if (!exists) throw new NotFoundException('Post not found');
  }

  private toPostView(post: Post): PostView {
    return {
      id: post._id.toString(),
      authorId: post.staffAuthored ? 'hbn' : post.authorId.toString(),
      ...(post.staffAuthored ? { staffAuthored: true } : {}),
      content: post.content,
      visibility: post.visibility,
      ...(post.image?.width
        ? { image: { width: post.image.width, height: post.image.height } }
        : {}),
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  private toCommentView(comment: PostComment): CommentView {
    return {
      id: comment._id.toString(),
      postId: comment.postId.toString(),
      authorId: comment.staffAuthored ? 'hbn' : comment.authorId.toString(),
      ...(comment.staffAuthored ? { staffAuthored: true } : {}),
      content: comment.content,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  private toObjectId(value: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value))
      throw new NotFoundException('Not found');
    return new Types.ObjectId(value);
  }

  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
