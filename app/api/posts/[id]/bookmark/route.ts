import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { OBJECT_ID, errorResponse } from "@/lib/api";
import { addBookmark, isBookmarked, removeBookmark } from "@/lib/bookmarks";
import { Post } from "@/models/Post";

type Context = { params: Promise<{ id: string }> };

// The bookmark always belongs to the session user; the URL only names the post.
async function resolveTarget(context: Context) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, response: errorResponse(401, "Sign in to save posts.") };

  const { id } = await context.params;
  if (!OBJECT_ID.test(id)) return { ok: false as const, response: errorResponse(404, "Post not found.") };

  await connectDB();
  if (!(await Post.exists({ _id: id }))) return { ok: false as const, response: errorResponse(404, "Post not found.") };

  return { ok: true as const, userId, postId: id };
}

export async function GET(_request: Request, context: Context) {
  const target = await resolveTarget(context);
  if (!target.ok) return target.response;

  return NextResponse.json(
    { isBookmarked: await isBookmarked(target.userId, target.postId) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(_request: Request, context: Context) {
  const target = await resolveTarget(context);
  if (!target.ok) return target.response;

  const result = await addBookmark(target.userId, target.postId);
  // The post was deleted between the check and the save.
  if (result === "not-found") return errorResponse(404, "Post not found.");
  return NextResponse.json({ isBookmarked: true }, { status: result === "created" ? 201 : 200 });
}

export async function DELETE(_request: Request, context: Context) {
  const target = await resolveTarget(context);
  if (!target.ok) return target.response;

  await removeBookmark(target.userId, target.postId);
  return new Response(null, { status: 204 });
}
