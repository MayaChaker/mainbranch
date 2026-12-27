import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { deletePost, updatePost } from "@/lib/post-write";
import { OBJECT_ID, errorResponse, readJson, refreshPostPages, validationError } from "@/lib/api";
import { postUpdateSchema } from "@/schemas/posts";

type Context = { params: Promise<{ id: string }> };

async function signedInUser() {
  const session = await auth();
  const id = session?.user?.id;
  return id ? { id, username: session.user?.username } : null;
}

export async function PATCH(request: Request, context: Context) {
  const user = await signedInUser();
  if (!user) return errorResponse(401, "Sign in first.");

  const { id } = await context.params;
  if (!OBJECT_ID.test(id)) return errorResponse(404, "Post not found.");

  const json = await readJson(request);
  if (!json.ok) return errorResponse(400, "The request body must be JSON.");
  const parsed = postUpdateSchema.safeParse(json.body);
  if (!parsed.success) return validationError(parsed.error);

  await connectDB();
  const result = await updatePost(id, user.id, parsed.data);
  if (result.status === "not-found") return errorResponse(404, "Post not found.");
  if (result.status === "forbidden") return errorResponse(403, "You can only edit your own posts.");

  refreshPostPages(result.post.slug, result.communitySlug, user.username);
  return NextResponse.json({ post: result.post });
}

export async function DELETE(_request: Request, context: Context) {
  const user = await signedInUser();
  if (!user) return errorResponse(401, "Sign in first.");

  const { id } = await context.params;
  if (!OBJECT_ID.test(id)) return errorResponse(404, "Post not found.");

  await connectDB();
  const result = await deletePost(id, user.id);
  if (result.status === "not-found") return errorResponse(404, "Post not found.");
  if (result.status === "forbidden") return errorResponse(403, "You can only delete your own posts.");

  refreshPostPages(result.post.slug, result.communitySlug, user.username);
  return new Response(null, { status: 204 });
}

