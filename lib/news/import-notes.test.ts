import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Story } from "@/models/Story";
import { importNotes, MANUAL_MODEL } from "./import-notes";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Story.init();
}, 180_000);

afterEach(async () => {
  await Story.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const NOW = new Date(Date.UTC(2026, 11, 28, 12));

let n = 0;
function story(extra: Record<string, unknown> = {}) {
  n += 1;
  return Story.create({
    url: `https://nextjs.org/blog/${n}`,
    title: `Story ${n}`,
    sourceId: "nextjs-blog",
    sourceName: "Next.js Blog",
    topic: "nextjs",
    community: "nextjs",
    label: "official",
    publishedAt: NOW,
    ...extra,
  });
}

const notes = (storyId: string, extra: Record<string, unknown> = {}) => ({
  storyId,
  meaning: "It matters.",
  advice: [{ audience: "If you use Next.js", action: "Upgrade." }],
  pros: ["Faster"],
  cons: [],
  resourceIds: ["nextjs-docs", "made-up"],
  ...extra,
});

describe("importNotes", () => {
  it("saves checked notes, marked as written by hand with Claude Code", async () => {
    const saved = await story();

    const result = await importNotes([notes(saved.id)], NOW);

    expect(result).toEqual({ saved: [saved.id], skipped: [] });
    const doc = await Story.findById(saved.id).lean();
    expect(doc?.insights).toMatchObject({
      meaning: "It matters.",
      resourceIds: ["nextjs-docs"],
      model: MANUAL_MODEL,
      generatedAt: NOW,
    });
    expect(doc?.insightsTriedAt).toEqual(NOW);
  });

  it("skips unknown stories, stories that have notes, and empty notes", async () => {
    const done = await story({
      insights: { meaning: "Old.", model: "claude-opus-5-6", generatedAt: NOW },
    });
    const empty = await story();
    const unknown = new mongoose.Types.ObjectId().toString();

    const result = await importNotes(
      [notes(unknown), notes(done.id), notes(empty.id, { meaning: " " }), { storyId: "bad" }],
      NOW,
    );

    expect(result.saved).toEqual([]);
    expect(result.skipped).toEqual([
      { storyId: unknown, reason: "story not found" },
      { storyId: done.id, reason: "already has notes" },
      { storyId: empty.id, reason: "empty notes" },
      { storyId: "bad", reason: "wrong format" },
    ]);
    expect((await Story.findById(done.id).lean())?.insights?.meaning).toBe("Old.");
  });
});
