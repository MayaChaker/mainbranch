import { describe, expect, it, vi } from "vitest";
import { buildInsightsRequest, cleanInsights, generateInsights, type InsightsStory } from "./insights";
import type { Resource } from "./resources";

const STORY: InsightsStory = {
  url: "https://nextjs.org/blog/next-17",
  title: "Next.js 17",
  summary: "A new major version.",
  sourceName: "Next.js Blog",
  community: "nextjs",
};

const RESOURCES: Resource[] = [
  { id: "nextjs-docs", title: "Next.js documentation", url: "https://nextjs.org/docs" },
  { id: "nextjs-blog", title: "Next.js blog", url: "https://nextjs.org/blog" },
];

const GOOD = {
  meaning: "Next.js 17 makes caching opt-in.",
  advice: [{ audience: "If you run Next.js 16", action: "Read the upgrade guide first." }],
  pros: ["Faster builds"],
  cons: ["Some APIs were removed"],
  resourceIds: ["nextjs-docs"],
};

describe("buildInsightsRequest", () => {
  const request = buildInsightsRequest(STORY, RESOURCES);
  const text = JSON.stringify(request.messages);

  it("uses Claude Opus 5.6 with an explicit effort and server-side fallbacks", () => {
    expect(request.model).toBe("claude-opus-5-6");
    expect(request.output_config?.effort).toBe("medium");
    expect(request.fallbacks).toBe("default");
    expect(request.betas).toContain("server-side-fallback-2026-07-01");
  });

  it("lets Claude open only the story's own site, twice at most", () => {
    expect(request.tools).toEqual([
      expect.objectContaining({ type: "web_fetch_20260318", allowed_domains: ["nextjs.org"], max_uses: 2 }),
    ]);
  });

  it("gives the story and the resource ids it may choose from", () => {
    expect(text).toContain(STORY.url);
    expect(text).toContain(STORY.title);
    expect(text).toContain("nextjs-docs");
    expect(text).toContain("nextjs-blog");
  });
});

describe("cleanInsights", () => {
  it("keeps only resource ids from our own list", () => {
    const insights = cleanInsights({ ...GOOD, resourceIds: ["nextjs-docs", "made-up"] }, RESOURCES);
    expect(insights?.resourceIds).toEqual(["nextjs-docs"]);
  });

  it("trims text, drops empty items and keeps three at most", () => {
    const insights = cleanInsights(
      { ...GOOD, meaning: "  Big change.  ", pros: [" a ", "", "b", "c", "d"], cons: ["   "] },
      RESOURCES,
    );
    expect(insights?.meaning).toBe("Big change.");
    expect(insights?.pros).toEqual(["a", "b", "c"]);
    expect(insights?.cons).toEqual([]);
  });

  it("drops advice without an action", () => {
    const insights = cleanInsights({ ...GOOD, advice: [{ audience: "Everyone", action: " " }] }, RESOURCES);
    expect(insights?.advice).toEqual([]);
  });

  it("saves nothing without a meaning", () => {
    expect(cleanInsights({ ...GOOD, meaning: "  " }, RESOURCES)).toBeNull();
  });
});

describe("generateInsights", () => {
  const reply = (stop_reason: string, parsed_output: unknown = null) => ({
    stop_reason,
    parsed_output,
    content: [{ type: "text", text: "…" }],
    model: "claude-opus-5-6",
  });

  it("returns the cleaned insights and the model that wrote them", async () => {
    const parse = vi.fn().mockResolvedValue(reply("end_turn", GOOD));
    const result = await generateInsights(STORY, RESOURCES, parse);
    expect(result).toEqual({ ok: true, model: "claude-opus-5-6", insights: cleanInsights(GOOD, RESOURCES) });
  });

  it("reports a refusal instead of saving anything", async () => {
    const parse = vi.fn().mockResolvedValue(reply("refusal"));
    expect(await generateInsights(STORY, RESOURCES, parse)).toEqual({ ok: false, reason: "refusal" });
  });

  it("discards an answer that did not match the schema", async () => {
    const parse = vi.fn().mockResolvedValue(reply("schema_enforcement_failed"));
    expect(await generateInsights(STORY, RESOURCES, parse)).toEqual({ ok: false, reason: "schema_enforcement_failed" });
  });

  it("continues a paused turn with what Claude already did", async () => {
    const parse = vi.fn().mockResolvedValueOnce(reply("pause_turn")).mockResolvedValueOnce(reply("end_turn", GOOD));
    const result = await generateInsights(STORY, RESOURCES, parse);
    expect(result.ok).toBe(true);
    expect(parse).toHaveBeenCalledTimes(2);
    const second = parse.mock.calls[1][0];
    expect(second.messages.at(-1)).toEqual({ role: "assistant", content: [{ type: "text", text: "…" }] });
  });

  it("gives up after a few pauses", async () => {
    const parse = vi.fn().mockResolvedValue(reply("pause_turn"));
    expect(await generateInsights(STORY, RESOURCES, parse)).toEqual({ ok: false, reason: "pause_turn" });
    expect(parse).toHaveBeenCalledTimes(3);
  });
});
