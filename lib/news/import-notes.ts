import { z } from "zod";
import { Story } from "@/models/Story";
import { cleanInsights, insightsSchema } from "./insights";
import { resourcesFor } from "./resources";

// Notes written by hand in a Claude Code session (no API credit needed), then
// saved with `npm run news:notes-import <file>`. They pass the same checks as
// the notes from the API: at most three items, only our own resource ids.
export const MANUAL_MODEL = "claude-code";

const entrySchema = insightsSchema.extend({ storyId: z.string().regex(/^[a-f0-9]{24}$/i) });

export type ImportResult = { saved: string[]; skipped: { storyId: string; reason: string }[] };

// Call connectDB() first. A story that already has notes is left as it is.
export async function importNotes(entries: unknown[], now = new Date()): Promise<ImportResult> {
  const result: ImportResult = { saved: [], skipped: [] };

  for (const entry of entries) {
    const parsed = entrySchema.safeParse(entry);
    if (!parsed.success) {
      const storyId = (entry as { storyId?: unknown })?.storyId;
      result.skipped.push({ storyId: typeof storyId === "string" ? storyId : "?", reason: "wrong format" });
      continue;
    }
    const { storyId, ...raw } = parsed.data;

    const story = await Story.findById(storyId, { community: 1, insights: 1 }).lean();
    if (!story) {
      result.skipped.push({ storyId, reason: "story not found" });
      continue;
    }
    if (story.insights) {
      result.skipped.push({ storyId, reason: "already has notes" });
      continue;
    }
    const insights = cleanInsights(raw, resourcesFor(story.community));
    if (!insights) {
      result.skipped.push({ storyId, reason: "empty notes" });
      continue;
    }

    await Story.updateOne(
      { _id: storyId, insights: null },
      { $set: { insights: { ...insights, model: MANUAL_MODEL, generatedAt: now }, insightsTriedAt: now } },
    );
    result.saved.push(storyId);
  }
  return result;
}
