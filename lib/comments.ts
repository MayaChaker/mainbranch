import { Types } from "mongoose";
import { Comment } from "@/models/Comment";
import { User } from "@/models/User";

export type CommentView = {
  id: string;
  content: string;
  createdAt: string;
  authorId: string;
  author: { name: string; username: string | null; image: string | null };
};

export async function listComments(postId: string): Promise<CommentView[]> {
  return Comment.aggregate<CommentView>([
    { $match: { postId: new Types.ObjectId(postId) } },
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
        author: {
          name: { $ifNull: [{ $first: "$authorDocs.name" }, { $ifNull: [{ $first: "$authorDocs.username" }, "A developer"] }] },
          username: { $ifNull: [{ $first: "$authorDocs.username" }, null] },
          image: { $ifNull: [{ $first: "$authorDocs.image" }, null] },
        },
      },
    },
  ]);
}

export async function addComment(postId: string, authorId: string, content: string): Promise<CommentView> {
  const comment = await Comment.create({ postId, authorId, content });
  const [view] = (await listComments(postId)).filter((c) => c.id === comment._id.toString());
  return view;
}

export async function deleteComment(
  commentId: string,
  userId: string,
): Promise<"deleted" | "not-found" | "forbidden"> {
  const comment = await Comment.findById(commentId).select("authorId").lean();
  if (!comment) return "not-found";
  if (comment.authorId.toString() !== userId) return "forbidden";
  await Comment.deleteOne({ _id: commentId });
  return "deleted";
}
