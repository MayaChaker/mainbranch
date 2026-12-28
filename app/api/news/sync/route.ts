import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { refuseWithoutSecret } from "@/lib/news/cron-auth";
import { syncNews } from "@/lib/news/sync";

// Reading about a dozen feeds, plus some story pages, can take a while.
export const maxDuration = 60;

// Called every hour by .github/workflows/news-sync.yml.
export async function POST(request: Request) {
  const refused = refuseWithoutSecret(request);
  if (refused) return refused;

  await connectDB();
  const result = await syncNews();
  if (result.saved > 0) revalidatePath("/");

  return NextResponse.json(result);
}
