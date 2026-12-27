import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";

export const OBJECT_ID = /^[a-f0-9]{24}$/i;

export function errorResponse(status: number, error: string, fields?: Record<string, string[] | undefined>) {
  return NextResponse.json(fields ? { error, fields } : { error }, { status });
}

export function validationError(error: ZodError) {
  const fields = error.flatten().fieldErrors as Record<string, string[] | undefined>;
  return errorResponse(400, error.issues[0]?.message ?? "Check the form.", fields);
}

export async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false };
  }
}

// Cached pages that show a post: home, the post itself, its community and the author's profile.
export function refreshPostPages(slug: string, communitySlug: string, authorUsername?: string) {
  revalidatePath("/");
  revalidatePath(`/blogs/${slug}`);
  if (communitySlug) revalidatePath(`/communities/${communitySlug}`);
  if (authorUsername) revalidatePath(`/profile/${authorUsername}`);
}
