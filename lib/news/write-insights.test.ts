import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Story } from "@/models/Story";
import type { generateInsights, InsightsResult, StoryInsights } from "./insights";
import { writeNextInsights } from "./write-insights";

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
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

const INSIGHTS: StoryInsights = {
  meaning: "It matters.",
  advice: [{ audience: "If you use Next.js", action: "Upgrade." }],
  pros: ["Faster"],
  cons: [],
  resourceIds: ["nextjs-docs"],
};

let n = 0;
function story(publishedAt: Date, extra: Record<string, unknown> = {}) {
  n += 1;
  return Story.create({
    url: `https://nextjs.org/blog/${n}`,
    title: `Story ${n}`,
    summary: "Short summary.",
    sourceId: "nextjs-blog",
    sourceName: "Next.js Blog",
    topic: "nextjs",
    community: "nextjs",
    label: "official",
    publishedAt,
    ...extra,
  });
}

const ok = (): InsightsResult => ({ ok: true, model: "claude-opus-5-6", insights: INSIGHTS });

describe("writeNextInsights", () => {
  it("writes the notes of the newest story that has none", async () => {
    await story(daysAgo(3));
    const newest = await story(daysAgo(1));
    const generate = vi.fn<typeof generateInsights>(async () => ok());

    const result = await writeNextInsights({ generate, now: NOW });

    expect(result).toEqual({ status: "saved", storyId: newest.id });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate.mock.calls[0][0]).toMatchObject({ url: newest.url, title: newest.title });
    const saved = await Story.findById(newest.id).lean();
    expect(saved?.insights).toMatchObject({ ...INSIGHTS, model: "claude-opus-5-6", generatedAt: NOW });
    expect(saved?.insightsTriedAt).toEqual(NOW);
  });

  it("passes the official resources of the story's community", async () => {
    await story(daysAgo(1));
    const generate = vi.fn<typeof generateInsights>(async () => ok());

    await writeNextInsights({ generate, now: NOW });

    const resources = generate.mock.calls[0][1];
    expect(resources.map((r: { id: string }) => r.id)).toContain("nextjs-docs");
  });

  it("skips stories already tried and stories older than a week", async () => {
    await story(daysAgo(1), { insightsTriedAt: daysAgo(1) });
    await story(daysAgo(9));
    const generate = vi.fn<typeof generateInsights>(async () => ok());

    expect(await writeNextInsights({ generate, now: NOW })).toEqual({ status: "idle" });
    expect(generate).not.toHaveBeenCalled();
  });

  it("does not try a story again after Claude declined it", async () => {
    const declined = await story(daysAgo(1));
    const generate = vi.fn(async (): Promise<InsightsResult> => ({ ok: false, reason: "refusal" }));

    expect(await writeNextInsights({ generate, now: NOW })).toEqual({
      status: "skipped",
      storyId: declined.id,
      reason: "refusal",
    });
    const saved = await Story.findById(declined.id).lean();
    expect(saved?.insights ?? null).toBeNull();
    expect(saved?.insightsTriedAt).toEqual(NOW);
    expect(await writeNextInsights({ generate, now: NOW })).toEqual({ status: "idle" });
  });

  it("tries again next time when the call itself failed", async () => {
    const failing = await story(daysAgo(1));
    const generate = vi.fn(async (): Promise<InsightsResult> => {
      throw new Error("network down");
    });

    await expect(writeNextInsights({ generate, now: NOW })).rejects.toThrow("network down");

    const saved = await Story.findById(failing.id).lean();
    expect(saved?.insightsTriedAt ?? null).toBeNull();
  });
});
