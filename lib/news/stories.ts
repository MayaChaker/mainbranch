import { escapeRegex } from "@/lib/escape-regex";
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

// Claude's notes as the story page shows them (see lib/news/insights.ts).
export type StoryNotes = {
  meaning: string;
  advice: { audience: string; action: string }[];
  pros: string[];
  cons: string[];
  resourceIds: string[];
  model: string;
  generatedAt: string;
};

export type StoryDetail = StoryCard & { insights: StoryNotes | null };

// One story for its page, or null when the id is unknown or not an id.
export async function getStory(id: string): Promise<StoryDetail | null> {
  if (!OBJECT_ID.test(id)) return null;
  const doc = await Story.findById(id).select(`${CARD_FIELDS} insights`).lean();
  if (!doc) return null;

  const notes = doc.insights;
  return {
    ...toCard(doc),
    insights: notes
      ? {
          meaning: notes.meaning,
          advice: notes.advice.map((a) => ({ audience: a.audience ?? "", action: a.action ?? "" })),
          pros: [...notes.pros],
          cons: [...notes.cons],
          resourceIds: [...notes.resourceIds],
          model: notes.model,
          generatedAt: notes.generatedAt.toISOString(),
        }
      : null,
  };
}

// Stories whose title or summary contains the search text (plain text, any case).
export async function searchStories(search: string, limit: number): Promise<StoryCard[]> {
  const pattern = new RegExp(escapeRegex(search), "i");
  const docs = await Story.find({ $or: [{ title: pattern }, { summary: pattern }] })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .select(CARD_FIELDS)
    .lean();
  return docs.map(toCard);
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
