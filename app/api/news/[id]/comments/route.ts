import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { OBJECT_ID, errorResponse, readJson, validationError } from "@/lib/api";
import { addComment, listComments } from "@/lib/comments";
import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { storyCommentInputSchema } from "@/schemas/comments";

type Context = { params: Promise<{ id: string }> };

// Public: the story page is cached, so its discussion asks here for the latest comments.
export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  if (!OBJECT_ID.test(id)) return errorResponse(404, "Story not found.");

  await connectDB();
  if (!(await Story.exists({ _id: id }))) return errorResponse(404, "Story not found.");

  return NextResponse.json(
    { comments: await listComments({ storyId: id }) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request, context: Context) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in to join the discussion.");

  const body = await readJson(request);
  if (!body.ok) return errorResponse(400, "The request body must be JSON.");
  const parsed = storyCommentInputSchema.safeParse(body.body);
  if (!parsed.success) return validationError(parsed.error);

  const { id } = await context.params;
  if (!OBJECT_ID.test(id)) return errorResponse(404, "Story not found.");

  await connectDB();
  if (!(await Story.exists({ _id: id }))) return errorResponse(404, "Story not found.");

  // The author is the signed-in user; any id sent in the body is ignored.
  const comment = await addComment({ storyId: id }, userId, parsed.data.content, parsed.data.parentId);
  if (comment === "parent-not-found") return errorResponse(404, "The comment you are replying to was not found.");

  // The story page shows the discussion, and the home page shows the comment count.
  revalidatePath(`/news/${id}`);
  revalidatePath("/");
  return NextResponse.json({ comment }, { status: 201 });
}
