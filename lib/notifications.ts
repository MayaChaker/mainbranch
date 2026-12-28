import { Types } from "mongoose";
import { Comment } from "@/models/Comment";
import { Notification } from "@/models/Notification";
import { Post } from "@/models/Post";
import { Story } from "@/models/Story";
import { User } from "@/models/User";

export type NotificationView = {
  id: string;
  type: "post-comment" | "comment-reply";
  read: boolean;
  createdAt: string;
  actor: { name: string; username: string | null; image: string | null };
  // The post or story the comment is on, and where to read it.
  title: string;
  href: string;
};

// The bell shows the newest ones; older ones are not worth a long list.
const LIST_LIMIT = 50;

type NewComment = {
  commentId: Types.ObjectId;
  authorId: string;
  postId?: string;
  storyId?: string;
  // The comment this one replies to, if any.
  parentId: Types.ObjectId | null;
};

// Called by addComment. A reply tells the author of the comment it answers;
// a comment on a post tells the post's author. Nobody is told about their own
// comment, and a new top-level comment on a story tells nobody (a story has
// no author on MainBranch).
export async function notifyAboutComment({ commentId, authorId, postId, storyId, parentId }: NewComment) {
  let recipient: Types.ObjectId | undefined;
  let type: NotificationView["type"];

  if (parentId) {
    recipient = (await Comment.findById(parentId).select("authorId").lean())?.authorId;
    type = "comment-reply";
  } else if (postId) {
    recipient = (await Post.findById(postId).select("authorId").lean())?.authorId;
    type = "post-comment";
  } else {
    return;
  }
  if (!recipient || recipient.toString() === authorId) return;

  await Notification.create({ userId: recipient, actorId: authorId, type, postId, storyId, commentId });
}

// Called by deleteComment, with the comment and its replies.
export async function deleteNotificationsFor(commentIds: Types.ObjectId[]) {
  await Notification.deleteMany({ commentId: { $in: commentIds } });
}

export function countUnread(userId: string): Promise<number> {
  return Notification.countDocuments({ userId: new Types.ObjectId(userId), read: false });
}

export async function markAllRead(userId: string) {
  await Notification.updateMany({ userId: new Types.ObjectId(userId), read: false }, { $set: { read: true } });
}

// The newest notifications, with who wrote and where. Read in four queries,
// whatever the number of notifications.
export async function listNotifications(userId: string): Promise<NotificationView[]> {
  const rows = await Notification.find({ userId: new Types.ObjectId(userId) })
    .sort({ createdAt: -1, _id: -1 })
    .limit(LIST_LIMIT)
    .lean();
  if (rows.length === 0) return [];

  const ids = (key: "actorId" | "postId" | "storyId") =>
    [...new Set(rows.map((row) => row[key]?.toString()).filter((id): id is string => Boolean(id)))];

  const [actors, posts, stories] = await Promise.all([
    User.find({ _id: { $in: ids("actorId") } }).select("name username image").lean(),
    Post.find({ _id: { $in: ids("postId") } }).select("title slug").lean(),
    Story.find({ _id: { $in: ids("storyId") } }).select("title").lean(),
  ]);
  const byId = <T extends { _id: Types.ObjectId }>(docs: T[]) => new Map(docs.map((doc) => [doc._id.toString(), doc]));
  const actorById = byId(actors);
  const postById = byId(posts);
  const storyById = byId(stories);

  const views: NotificationView[] = [];
  for (const row of rows) {
    const actor = actorById.get(row.actorId.toString());
    const post = row.postId ? postById.get(row.postId.toString()) : undefined;
    const story = row.storyId ? storyById.get(row.storyId.toString()) : undefined;
    // The post, story or person may have been deleted since.
    if (!actor || (!post && !story)) continue;

    views.push({
      id: row._id.toString(),
      type: row.type,
      read: row.read,
      createdAt: row.createdAt.toISOString(),
      actor: { name: actor.name ?? actor.username ?? "Someone", username: actor.username ?? null, image: actor.image ?? null },
      title: post?.title ?? story?.title ?? "",
      href: post ? `/blogs/${post.slug}#comments` : `/news/${row.storyId}#discussion`,
    });
  }
  return views;
}
