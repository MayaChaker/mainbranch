import { Story } from "@/models/Story";
import { generateInsights } from "./insights";
import { resourcesFor } from "./resources";

// Only fresh news gets notes: old stories are rarely opened, and a first run
// must not spend money on the whole backlog.
const MAX_AGE_DAYS = 7;

export type WriteInsightsResult =
  | { status: "idle" }
  | { status: "saved"; storyId: string }
  | { status: "skipped"; storyId: string; reason: string };

// Writes Claude's notes for one story: the newest one from the last week that
// has none and was not tried yet. One per call keeps each call short.
// Call connectDB() first.
export async function writeNextInsights({
  generate = generateInsights,
  now = new Date(),
}: { generate?: typeof generateInsights; now?: Date } = {}): Promise<WriteInsightsResult> {
  // Mark the story as tried in the same step that picks it, so two calls at
  // the same time never pay for the same story.
  const story = await Story.findOneAndUpdate(
    {
      insights: null,
      insightsTriedAt: null,
      publishedAt: { $gte: new Date(now.getTime() - MAX_AGE_DAYS * 86_400_000) },
    },
    { $set: { insightsTriedAt: now } },
    { sort: { publishedAt: -1 }, returnDocument: "after" },
  ).lean();
  if (!story) return { status: "idle" };
  const storyId = story._id.toString();

  let result;
  try {
    result = await generate(
      {
        url: story.url,
        title: story.title,
        summary: story.summary ?? "",
        sourceName: story.sourceName,
        community: story.community,
      },
      resourcesFor(story.community),
    );
  } catch (error) {
    // Network or API trouble (not Claude's answer): try again next time.
    await Story.updateOne({ _id: story._id }, { $set: { insightsTriedAt: null } });
    throw error;
  }

  if (!result.ok) return { status: "skipped", storyId, reason: result.reason };

  await Story.updateOne(
    { _id: story._id },
    { $set: { insights: { ...result.insights, model: result.model, generatedAt: now } } },
  );
  return { status: "saved", storyId };
}
