import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { addComment } from "@/lib/comments";
import { Post } from "@/models/Post";
import { commentInputSchema } from "@/schemas/comments";

type Context = { params: Promise<{ id: string }> };

const OBJECT_ID = /^[a-f0-9]{24}$/i;

export async function POST(request: Request, context: Context) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Sign in to comment." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be JSON." }, { status: 400 });
  }
  const parsed = commentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "The comment is not valid." },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  const notFound = NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (!OBJECT_ID.test(id)) return notFound;

  await connectDB();
  const post = await Post.findById(id).select("slug").lean();
  if (!post) return notFound;

  // The author is the signed-in user; any id sent in the body is ignored.
  const comment = await addComment(id, userId, parsed.data.content);
  revalidatePath(`/blogs/${post.slug}`);
  return NextResponse.json({ comment }, { status: 201 });
}
