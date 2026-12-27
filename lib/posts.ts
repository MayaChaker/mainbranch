import { Types } from "mongoose";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { Community } from "@/models/Community";
import { Comment } from "@/models/Comment";
import { escapeRegex } from "@/lib/escape-regex";
import type { PostsQuery } from "@/schemas/posts-query";

const WORDS_PER_MINUTE = 200;

export type PostPreview = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  createdAt: string;
  authorName: string;
  authorUsername: string | null;
  community: { name: string; slug: string };
  coverImage: string | null;
  authorImage: string | null;
  topics: string[];
  readMinutes: number;
  commentCount: number;
};

export async function listLatestPosts(
  limit: number,
  { communityId, authorId }: { communityId?: string; authorId?: string } = {},
): Promise<PostPreview[]> {
  const match: Record<string, unknown> = {};
  if (communityId) match.communityId = new Types.ObjectId(communityId);
  if (authorId) match.authorId = new Types.ObjectId(authorId);
  return previews(match, 0, limit);
}

// Newest first, one page, with author, community and comment count.
function previews(match: Record<string, unknown>, skip: number, limit: number): Promise<PostPreview[]> {
  return Post.aggregate<PostPreview>([
    { $match: match },
    { $sort: { createdAt: -1, _id: -1 } },
    { $skip: skip },
    { $limit: limit },
    {
      $lookup: {
        from: User.collection.name,
        localField: "authorId",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1, username: 1, image: 1 } }],
        as: "author",
      },
    },
    {
      $lookup: {
        from: Community.collection.name,
        localField: "communityId",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1, slug: 1 } }],
        as: "community",
      },
    },
    {
      $lookup: {
        from: Comment.collection.name,
        localField: "_id",
        foreignField: "postId",
        pipeline: [{ $count: "count" }],
        as: "comments",
      },
    },
    {
      $project: {
        _id: 0,
        id: { $toString: "$_id" },
        title: 1,
        slug: 1,
        excerpt: 1,
        createdAt: { $dateToString: { date: "$createdAt" } },
        authorName: {
          $ifNull: [
            { $first: "$author.name" },
            { $ifNull: [{ $first: "$author.username" }, "A developer"] },
          ],
        },
        authorUsername: { $ifNull: [{ $first: "$author.username" }, null] },
        community: { $first: "$community" },
        coverImage: { $ifNull: ["$coverImage", null] },
        authorImage: { $ifNull: [{ $first: "$author.image" }, null] },
        topics: 1,
        readMinutes: {
          $max: [
            1,
            {
              $ceil: {
                $divide: [
                  { $size: { $split: [{ $trim: { input: "$content" } }, " "] } },
                  WORDS_PER_MINUTE,
                ],
              },
            },
          ],
        },
        commentCount: { $ifNull: [{ $first: "$comments.count" }, 0] },
      },
    },
  ]);
}

// Previews for a known list of posts (for example bookmarks). Order is up to the caller.
export function listPostPreviewsByIds(ids: Types.ObjectId[]): Promise<PostPreview[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return previews({ _id: { $in: ids } }, 0, ids.length);
}

export async function countPostsByCommunity(): Promise<Record<string, number>> {
  const rows = await Post.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $group: { _id: "$communityId", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id.toString(), row.count]));
}

export type PostDetails = Omit<PostPreview, "authorName" | "authorImage"> & {
  content: string;
  authorId: string;
  author: { name: string; username: string | null; headline: string; image: string | null };
};

export async function getPostBySlug(slug: string): Promise<PostDetails | null> {
  const [post] = await Post.aggregate<PostDetails>([
    { $match: { slug: slug.toLowerCase() } },
    { $limit: 1 },
    {
      $lookup: {
        from: User.collection.name,
        localField: "authorId",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1, username: 1, headline: 1, image: 1 } }],
        as: "authorDocs",
      },
    },
    {
      $lookup: {
        from: Community.collection.name,
        localField: "communityId",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1, slug: 1 } }],
        as: "community",
      },
    },
    {
      $lookup: {
        from: Comment.collection.name,
        localField: "_id",
        foreignField: "postId",
        pipeline: [{ $count: "count" }],
        as: "comments",
      },
    },
    {
      $project: {
        _id: 0,
        id: { $toString: "$_id" },
        title: 1,
        slug: 1,
        excerpt: 1,
        content: 1,
        authorId: { $toString: "$authorId" },
        createdAt: { $dateToString: { date: "$createdAt" } },
        coverImage: { $ifNull: ["$coverImage", null] },
        topics: 1,
        community: { $first: "$community" },
        author: {
          name: { $ifNull: [{ $first: "$authorDocs.name" }, { $ifNull: [{ $first: "$authorDocs.username" }, "A developer"] }] },
          username: { $ifNull: [{ $first: "$authorDocs.username" }, null] },
          headline: { $ifNull: [{ $first: "$authorDocs.headline" }, ""] },
          image: { $ifNull: [{ $first: "$authorDocs.image" }, null] },
        },
        readMinutes: {
          $max: [1, { $ceil: { $divide: [{ $size: { $split: [{ $trim: { input: "$content" } }, " "] } }, WORDS_PER_MINUTE] } }],
        },
        commentCount: { $ifNull: [{ $first: "$comments.count" }, 0] },
      },
    },
  ]);
  return post ?? null;
}

export const POSTS_PAGE_SIZE = 10;

export async function listPosts({ search, topic, community, page }: Partial<Omit<PostsQuery, "page">> & { page: number }) {
  const match: Record<string, unknown> = {};
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    match.$or = [{ title: pattern }, { excerpt: pattern }];
  }
  if (topic) match.topics = topic;
  if (community) {
    const found = await Community.findOne({ slug: community }).select("_id").lean();
    if (!found) return { items: [] as PostPreview[], page, totalPages: 1, total: 0 };
    match.communityId = found._id;
  }

  const [items, total] = await Promise.all([
    previews(match, (page - 1) * POSTS_PAGE_SIZE, POSTS_PAGE_SIZE),
    Post.countDocuments(match),
  ]);
  return { items, page, totalPages: Math.max(1, Math.ceil(total / POSTS_PAGE_SIZE)), total };
}
