import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { deleteComment } from "@/lib/comments";
import { Comment } from "@/models/Comment";
import { Post } from "@/models/Post";

type Context = { params: Promise<{ id: string }> };

const OBJECT_ID = /^[a-f0-9]{24}$/i;

export async function DELETE(_request: Request, context: Context) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { id } = await context.params;
  const notFound = NextResponse.json({ error: "Comment not found." }, { status: 404 });
  if (!OBJECT_ID.test(id)) return notFound;

  await connectDB();
  const comment = await Comment.findById(id).select("postId storyId").lean();
  const result = await deleteComment(id, userId);
  if (result === "not-found") return notFound;
  if (result === "forbidden") {
    return NextResponse.json({ error: "You can only delete your own comments." }, { status: 403 });
  }

  // Refresh the cached page that showed the comment: a post page, or a story
  // page and the home page with its comment counts.
  if (comment?.storyId) {
    revalidatePath(`/news/${comment.storyId.toString()}`);
    revalidatePath("/");
  } else if (comment?.postId) {
    const post = await Post.findById(comment.postId).select("slug").lean();
    if (post) revalidatePath(`/blogs/${post.slug}`);
  }
  return new Response(null, { status: 204 });
}
