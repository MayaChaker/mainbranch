import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { createPost } from "@/lib/post-write";
import { errorResponse, readJson, refreshPostPages, validationError } from "@/lib/api";
import { postInputSchema } from "@/schemas/posts";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in to write a post.");

  const json = await readJson(request);
  if (!json.ok) return errorResponse(400, "The request body must be JSON.");
  const parsed = postInputSchema.safeParse(json.body);
  if (!parsed.success) return validationError(parsed.error);

  await connectDB();
  // The author is the signed-in user; any author id in the body is ignored.
  const result = await createPost(userId, parsed.data);
  if (result.status === "no-community") return errorResponse(400, "Choose a community.", { communityId: ["Choose a community."] });
  if (result.status === "not-member") return errorResponse(403, "Join this community before posting in it.");

  refreshPostPages(result.post.slug, result.communitySlug, session.user?.username);
  return NextResponse.json({ post: result.post }, { status: 201 });
}
