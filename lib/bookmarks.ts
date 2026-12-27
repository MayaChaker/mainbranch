import { Types } from "mongoose";
import { Bookmark } from "@/models/Bookmark";
import { Post } from "@/models/Post";
import { listPostPreviewsByIds, type PostPreview } from "@/lib/posts";

export const BOOKMARKS_PAGE_SIZE = 10;

export type SavedPost = PostPreview & { savedAt: string };

export type BookmarkList = {
  items: SavedPost[];
  page: number;
  totalPages: number;
  total: number;
};

function ids(userId: string, postId: string) {
  return { userId: new Types.ObjectId(userId), postId: new Types.ObjectId(postId) };
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function addBookmark(userId: string, postId: string): Promise<"created" | "exists" | "not-found"> {
  if (!(await Post.exists({ _id: postId }))) return "not-found";
  const key = ids(userId, postId);
  try {
    const result = await Bookmark.updateOne(key, { $setOnInsert: key }, { upsert: true });
    return result.upsertedCount === 1 ? "created" : "exists";
  } catch (error) {
    // Two saves at the same moment: the unique index lets only one insert win.
    if (isDuplicateKeyError(error)) return "exists";
    throw error;
  }
}

export async function removeBookmark(userId: string, postId: string): Promise<void> {
  await Bookmark.deleteOne(ids(userId, postId));
}

export async function isBookmarked(userId: string, postId: string): Promise<boolean> {
  return (await Bookmark.exists(ids(userId, postId))) !== null;
}

// Most recently saved first. Uses the { userId, createdAt: -1 } index.
export async function listBookmarks(userId: string, page: number): Promise<BookmarkList> {
  const filter = { userId: new Types.ObjectId(userId) };
  const [bookmarks, total] = await Promise.all([
    Bookmark.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * BOOKMARKS_PAGE_SIZE)
      .limit(BOOKMARKS_PAGE_SIZE)
      .select("postId createdAt")
      .lean(),
    Bookmark.countDocuments(filter),
  ]);

  const posts = await listPostPreviewsByIds(bookmarks.map((bookmark) => bookmark.postId));
  const byId = new Map(posts.map((post) => [post.id, post]));
  const items = bookmarks.flatMap((bookmark) => {
    const post = byId.get(bookmark.postId.toString());
    return post ? [{ ...post, savedAt: bookmark.createdAt.toISOString() }] : [];
  });

  return { items, page, totalPages: Math.max(1, Math.ceil(total / BOOKMARKS_PAGE_SIZE)), total };
}
