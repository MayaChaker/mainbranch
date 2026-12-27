import mongoose, { Types } from "mongoose";
import { Bookmark } from "@/models/Bookmark";
import { Comment } from "@/models/Comment";
import { Community } from "@/models/Community";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { slugFromTitle } from "@/lib/slug";
import type { PostInput, PostUpdate } from "@/schemas/posts";

const MAX_ATTEMPTS = 5;

type SavedPost = { id: string; slug: string; title: string };

function isDuplicateKeyError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

function suffix() {
  return Math.random().toString(36).slice(2, 6).padEnd(4, "0");
}

export async function createPost(
  authorId: string,
  input: PostInput,
): Promise<
  | { status: "created"; post: SavedPost; communitySlug: string }
  | { status: "not-member" }
  | { status: "no-community" }
> {
  const community = await Community.findById(input.communityId).select("slug").lean();
  if (!community) return { status: "no-community" };

  const member = await Membership.exists({ userId: new Types.ObjectId(authorId), communityId: community._id });
  if (!member) return { status: "not-member" };

  // The unique index on slug decides; a taken slug gets a short suffix and we try again.
  const base = slugFromTitle(input.title);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const slug = attempt === 0 ? base : `${base.slice(0, 64)}-${suffix()}`;
    try {
      const post = await Post.create({ ...input, slug, authorId });
      return {
        status: "created",
        post: { id: post._id.toString(), slug: post.slug, title: post.title },
        communitySlug: community.slug,
      };
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }
  throw new Error("Could not find a free slug for this post.");
}

type OwnedResult<T> =
  | { status: "not-found" }
  | { status: "forbidden" }
  | ({ status: T } & { post: SavedPost; communitySlug: string });

async function ownedPost(postId: string, userId: string) {
  const post = await Post.findById(postId).select("authorId slug title communityId").lean();
  if (!post) return { status: "not-found" as const };
  if (post.authorId.toString() !== userId) return { status: "forbidden" as const };
  const community = await Community.findById(post.communityId).select("slug").lean();
  return { status: "ok" as const, post, communitySlug: community?.slug ?? "" };
}

export async function updatePost(postId: string, userId: string, change: PostUpdate): Promise<OwnedResult<"updated">> {
  const owned = await ownedPost(postId, userId);
  if (owned.status !== "ok") return owned;

  // The slug stays the same, so links to the post keep working after a new title.
  const updated = await Post.findByIdAndUpdate(postId, { $set: change }, { returnDocument: "after", runValidators: true })
    .select("slug title")
    .lean();
  if (!updated) return { status: "not-found" };
  return {
    status: "updated",
    post: { id: postId, slug: updated.slug, title: updated.title },
    communitySlug: owned.communitySlug,
  };
}

export async function deletePost(postId: string, userId: string): Promise<OwnedResult<"deleted">> {
  const owned = await ownedPost(postId, userId);
  if (owned.status !== "ok") return owned;

  // Post, comments and bookmarks go together or not at all (decision 007).
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const id = new Types.ObjectId(postId);
      await Comment.deleteMany({ postId: id }, { session });
      await Bookmark.deleteMany({ postId: id }, { session });
      await Post.deleteOne({ _id: id }, { session });
    });
  } finally {
    await session.endSession();
  }
  return {
    status: "deleted",
    post: { id: postId, slug: owned.post.slug, title: owned.post.title },
    communitySlug: owned.communitySlug,
  };
}
