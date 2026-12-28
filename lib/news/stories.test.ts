import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Story } from "@/models/Story";
import { getStory, listLatestStories, listRelatedStories } from "./stories";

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

let n = 0;
function story(sourceId: string, day: number, extra: Record<string, unknown> = {}) {
  n += 1;
  return Story.create({
    url: `https://${sourceId}.dev/${n}`,
    title: `${sourceId} story ${n}`,
    summary: "Short summary.",
    image: null,
    sourceId,
    sourceName: sourceId,
    topic: "ai",
    community: "ai",
    label: "official",
    publishedAt: new Date(Date.UTC(2026, 11, day)),
    ...extra,
  });
}

describe("listLatestStories", () => {
  it("returns the newest stories as plain cards", async () => {
    const saved = await story("nextjs", 16, { image: "https://nextjs.org/og.png", topic: "nextjs", community: "nextjs" });

    expect(await listLatestStories()).toEqual([
      {
        id: saved._id.toString(),
        url: saved.url,
        title: saved.title,
        summary: "Short summary.",
        image: "https://nextjs.org/og.png",
        sourceName: "nextjs",
        topic: "nextjs",
        community: "nextjs",
        label: "official",
        publishedAt: "2026-12-16T00:00:00.000Z",
      },
    ]);
  });

  it("keeps at most two stories from one source, so one busy feed cannot fill the section", async () => {
    for (const day of [20, 21, 22, 23]) await story("node", day);
    await story("react", 1);

    const stories = await listLatestStories(9);

    expect(stories.map((s) => s.sourceName)).toEqual(["node", "node", "react"]);
    expect(stories[0].publishedAt).toBe("2026-12-23T00:00:00.000Z");
  });

  it("stops at the limit", async () => {
    for (const source of ["a", "b", "c", "d"]) await story(source, 10);

    expect(await listLatestStories(3)).toHaveLength(3);
  });
});

describe("getStory", () => {
  it("returns one story as a card", async () => {
    const saved = await story("nextjs", 16, { topic: "nextjs", community: "nextjs" });

    expect(await getStory(saved._id.toString())).toMatchObject({ id: saved._id.toString(), title: saved.title, community: "nextjs" });
  });

  it("includes Claude's notes, or null when there are none yet", async () => {
    const insights = {
      meaning: "It matters.",
      advice: [{ audience: "If you use Next.js", action: "Upgrade." }],
      pros: ["Faster"],
      cons: ["Breaking changes"],
      resourceIds: ["nextjs-docs"],
      model: "claude-opus-5-6",
      generatedAt: new Date(Date.UTC(2026, 11, 28)),
    };
    const withNotes = await story("nextjs", 16, { insights });
    const without = await story("nextjs", 17);

    expect((await getStory(withNotes.id))?.insights).toEqual({
      meaning: "It matters.",
      advice: [{ audience: "If you use Next.js", action: "Upgrade." }],
      pros: ["Faster"],
      cons: ["Breaking changes"],
      resourceIds: ["nextjs-docs"],
      model: "claude-opus-5-6",
      generatedAt: "2026-12-28T00:00:00.000Z",
    });
    expect((await getStory(without.id))?.insights).toBeNull();
  });

  it("returns null for an unknown or invalid id", async () => {
    expect(await getStory(new mongoose.Types.ObjectId().toString())).toBeNull();
    expect(await getStory("not-an-id")).toBeNull();
  });
});

describe("listRelatedStories", () => {
  it("returns the newest other stories on the same topic", async () => {
    const current = await story("a", 20, { topic: "react" });
    await story("b", 10, { topic: "react" });
    await story("c", 15, { topic: "react" });
    await story("d", 25, { topic: "python" });

    const related = await listRelatedStories("react", current._id.toString(), 3);

    expect(related.map((s) => s.sourceName)).toEqual(["c", "b"]);
  });
});
