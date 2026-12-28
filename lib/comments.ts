import { Types } from "mongoose";
import { Comment } from "@/models/Comment";
import { User } from "@/models/User";
import { deleteNotificationsFor, notifyAboutComment } from "./notifications";

// What a comment belongs to: a post or a news story.
export type CommentTarget = { postId: string } | { storyId: string };

export type CommentView = {
  id: string;
  content: string;
  createdAt: string;
  authorId: string;
  // The top comment this one answers, or null for a top comment.
  parentId: string | null;
  author: { name: string; username: string | null; image: string | null };
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;

function targetFilter(target: CommentTarget) {
  return "postId" in target
    ? { postId: new Types.ObjectId(target.postId) }
    : { storyId: new Types.ObjectId(target.storyId) };
}

// Oldest first, replies included; the page groups replies under their comment.
export async function listComments(target: CommentTarget): Promise<CommentView[]> {
  return Comment.aggregate<CommentView>([
    { $match: targetFilter(target) },
    { $sort: { createdAt: 1, _id: 1 } },
    {
      $lookup: {
        from: User.collection.name,
        localField: "authorId",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1, username: 1, image: 1 } }],
        as: "authorDocs",
      },
    },
    {
      $project: {
        _id: 0,
        id: { $toString: "$_id" },
        content: 1,
        createdAt: { $dateToString: { date: "$createdAt" } },
        authorId: { $toString: "$authorId" },
        parentId: { $ifNull: [{ $toString: "$parentId" }, null] },
        author: {
          name: { $ifNull: [{ $first: "$authorDocs.name" }, { $ifNull: [{ $first: "$authorDocs.username" }, "A developer"] }] },
          username: { $ifNull: [{ $first: "$authorDocs.username" }, null] },
          image: { $ifNull: [{ $first: "$authorDocs.image" }, null] },
        },
      },
    },
  ]);
}

// Adds a comment, or a reply when parentId is given. The parent must be on the
// same post or story. A reply to a reply goes under the same top comment, so
// threads stay one level deep and readable on a phone.
export async function addComment(
  target: CommentTarget,
  authorId: string,
  content: string,
  parentId?: string,
): Promise<CommentView | "parent-not-found"> {
  let topId: Types.ObjectId | null = null;
  if (parentId) {
    if (!OBJECT_ID.test(parentId)) return "parent-not-found";
    const parent = await Comment.findOne({ _id: parentId, ...targetFilter(target) }).select("parentId").lean();
    if (!parent) return "parent-not-found";
    topId = parent.parentId ?? parent._id;
  }

  const comment = await Comment.create({ ...targetFilter(target), authorId, content, parentId: topId });
  await notifyAboutComment({ commentId: comment._id, authorId, ...target, parentId: topId });
  const [view] = (await listComments(target)).filter((c) => c.id === comment._id.toString());
  return view;
}

// Only the author may delete a comment. Its replies go with it.
export async function deleteComment(
  commentId: string,
  userId: string,
): Promise<"deleted" | "not-found" | "forbidden"> {
  const comment = await Comment.findById(commentId).select("authorId").lean();
  if (!comment) return "not-found";
  if (comment.authorId.toString() !== userId) return "forbidden";
  const thread = await Comment.find({ $or: [{ _id: comment._id }, { parentId: comment._id }] }).select("_id").lean();
  const ids = thread.map((c) => c._id);
  await Comment.deleteMany({ _id: { $in: ids } });
  await deleteNotificationsFor(ids);
  return "deleted";
}

// Comments and replies per story, for the "N comments" on the story cards.
// Stories with none are left out.
export async function countCommentsByStory(storyIds: string[]): Promise<Record<string, number>> {
  const ids = storyIds.filter((id) => OBJECT_ID.test(id)).map((id) => new Types.ObjectId(id));
  if (ids.length === 0) return {};

  const rows = await Comment.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { storyId: { $in: ids } } },
    { $group: { _id: "$storyId", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id.toString(), row.count]));
}
