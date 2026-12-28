import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { errorResponse } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { refuseWithoutSecret } from "@/lib/news/cron-auth";
import { writeNextInsights } from "@/lib/news/write-insights";

// Claude reads the article before writing, which can take a minute or more.
export const maxDuration = 300;

// Called by .github/workflows/news-sync.yml after the sync, a few times an
// hour. Each call writes the notes of one story (lib/news/write-insights.ts).
export async function POST(request: Request) {
  const refused = refuseWithoutSecret(request);
  if (refused) return refused;
  if (!process.env.ANTHROPIC_API_KEY) return errorResponse(503, "AI notes are not set up.");

  await connectDB();
  try {
    const result = await writeNextInsights();
    if (result.status === "saved") revalidatePath(`/news/${result.storyId}`);
    return NextResponse.json(result);
  } catch (error) {
    // The story is left untried and gets another turn next hour.
    console.error("AI notes failed:", error instanceof Error ? error.message : error);
    return errorResponse(502, "Could not write the AI notes this time.");
  }
}
