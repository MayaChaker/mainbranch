import { Story } from "@/models/Story";
import type { StoryLabel } from "./parse";

export type StoryCard = {
  id: string;
  url: string;
  title: string;
  summary: string;
  image: string | null;
  sourceName: string;
  topic: string;
  community: string;
  label: StoryLabel;
  publishedAt: string;
};

const PER_SOURCE = 2;

// The newest stories for the home page, at most PER_SOURCE from one source:
// Node.js can ship five releases in a week and would push everything else out.
export async function listLatestStories(limit = 9): Promise<StoryCard[]> {
  const docs = await Story.find()
    .sort({ publishedAt: -1 })
    .limit(limit * 6)
    .select("url title summary image sourceId sourceName topic community label publishedAt")
    .lean();

  const perSource = new Map<string, number>();
  const cards: StoryCard[] = [];

  for (const doc of docs) {
    const count = perSource.get(doc.sourceId) ?? 0;
    if (count >= PER_SOURCE) continue;
    perSource.set(doc.sourceId, count + 1);

    cards.push({
      id: doc._id.toString(),
      url: doc.url,
      title: doc.title,
      summary: doc.summary ?? "",
      image: doc.image ?? null,
      sourceName: doc.sourceName,
      topic: doc.topic,
      community: doc.community,
      label: doc.label as StoryLabel,
      publishedAt: doc.publishedAt.toISOString(),
    });
    if (cards.length === limit) break;
  }

  return cards;
}
