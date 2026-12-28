import { Story, type StoryDoc } from "@/models/Story";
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
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const CARD_FIELDS = "url title summary image sourceId sourceName topic community label publishedAt";

type StoryRow = Pick<StoryDoc, "url" | "title" | "summary" | "image" | "sourceName" | "topic" | "community" | "label" | "publishedAt"> & {
  _id: { toString(): string };
};

function toCard(doc: StoryRow): StoryCard {
  return {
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
  };
}

// The newest stories for the home page, at most PER_SOURCE from one source:
// Node.js can ship five releases in a week and would push everything else out.
export async function listLatestStories(limit = 9): Promise<StoryCard[]> {
  const docs = await Story.find().sort({ publishedAt: -1 }).limit(limit * 6).select(CARD_FIELDS).lean();

  const perSource = new Map<string, number>();
  const cards: StoryCard[] = [];

  for (const doc of docs) {
    const count = perSource.get(doc.sourceId) ?? 0;
    if (count >= PER_SOURCE) continue;
    perSource.set(doc.sourceId, count + 1);
    cards.push(toCard(doc));
    if (cards.length === limit) break;
  }

  return cards;
}

// One story for its page, or null when the id is unknown or not an id.
export async function getStory(id: string): Promise<StoryCard | null> {
  if (!OBJECT_ID.test(id)) return null;
  const doc = await Story.findById(id).select(CARD_FIELDS).lean();
  return doc ? toCard(doc) : null;
}

// "More in #topic" on a story page: the newest other stories on the same topic.
export async function listRelatedStories(topic: string, excludeId: string, limit = 3): Promise<StoryCard[]> {
  const docs = await Story.find({ topic, _id: { $ne: excludeId } })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .select(CARD_FIELDS)
    .lean();
  return docs.map(toCard);
}
