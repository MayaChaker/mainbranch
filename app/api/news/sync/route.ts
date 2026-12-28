import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { errorResponse } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { syncNews } from "@/lib/news/sync";

// Reading about a dozen feeds, plus some story pages, can take a while.
export const maxDuration = 60;

// Called every hour by .github/workflows/news-sync.yml. Only a caller that
// knows NEWS_SYNC_SECRET may run it, so strangers cannot make our server fetch
// all the feeds again and again.
export async function POST(request: Request) {
  const secret = process.env.NEWS_SYNC_SECRET;
  if (!secret) return errorResponse(503, "News sync is not set up.");

  const sent = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!request.headers.get("authorization")?.startsWith("Bearer ") || !sameSecret(sent, secret)) {
    return errorResponse(401, "Not allowed.");
  }

  await connectDB();
  const result = await syncNews();
  if (result.saved > 0) revalidatePath("/");

  return NextResponse.json(result);
}

// Compares in constant time, so the answer time does not leak how many
// characters of a guess were right. Hashing first gives equal lengths.
function sameSecret(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
