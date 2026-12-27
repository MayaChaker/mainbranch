import { Types } from "mongoose";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { Community } from "@/models/Community";
import { Comment } from "@/models/Comment";

const WORDS_PER_MINUTE = 200;

export type PostPreview = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  createdAt: string;
  authorName: string;
  community: { name: string; slug: string };
  coverImage: string | null;
  authorImage: string | null;
  topics: string[];
  readMinutes: number;
  commentCount: number;
};

export async function listLatestPosts(
  limit: number,
  { communityId }: { communityId?: string } = {},
): Promise<PostPreview[]> {
  const match = communityId
    ? { communityId: new Types.ObjectId(communityId) }
    : {};

  return Post.aggregate<PostPreview>([
    { $match: match },
    { $sort: { createdAt: -1, _id: -1 } },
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

export async function countPostsByCommunity(): Promise<Record<string, number>> {
  const rows = await Post.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $group: { _id: "$communityId", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id.toString(), row.count]));
}
