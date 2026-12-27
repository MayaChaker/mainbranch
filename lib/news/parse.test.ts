import { describe, expect, it } from "vitest";
import { parseFeed } from "./parse";
import type { NewsSource } from "./sources";

const source: NewsSource = {
  id: "nextjs-blog",
  name: "Next.js",
  url: "https://nextjs.org/feed.xml",
  topic: "nextjs",
  community: "nextjs",
  kind: "official",
};

const rss = (items: string) => `<?xml version="1.0"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel><title>Blog</title>${items}</channel>
</rss>`;

const atom = (entries: string) => `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <title>Releases</title>${entries}
</feed>`;

describe("parseFeed", () => {
  it("reads RSS items into stories", () => {
    const xml = rss(`
      <item>
        <title>Next.js 16.5</title>
        <link>https://nextjs.org/blog/next-16-5</link>
        <description><![CDATA[<p>Faster builds &amp; <b>better</b> caching.</p>]]></description>
        <pubDate>Tue, 16 Dec 2026 18:00:00 GMT</pubDate>
        <enclosure url="https://nextjs.org/og/16-5.png" type="image/png" />
      </item>`);

    expect(parseFeed(xml, source)).toEqual([
      {
        url: "https://nextjs.org/blog/next-16-5",
        title: "Next.js 16.5",
        summary: "Faster builds & better caching.",
        image: "https://nextjs.org/og/16-5.png",
        publishedAt: new Date("2026-12-16T18:00:00Z"),
        label: "official",
      },
    ]);
  });

  it("reads Atom entries, using the alternate link and media thumbnail", () => {
    const xml = atom(`
      <entry>
        <title>v2.1.358</title>
        <link rel="related" href="https://example.com/other" />
        <link rel="alternate" href="https://github.com/anthropics/claude-code/releases/tag/v2.1.358" />
        <updated>2026-12-24T10:00:00Z</updated>
        <content type="html">&lt;ul&gt;&lt;li&gt;Windows fix&lt;/li&gt;&lt;/ul&gt;</content>
        <media:thumbnail url="https://opengraph.githubassets.com/x.png" />
      </entry>`);

    expect(parseFeed(xml, source)).toEqual([
      expect.objectContaining({
        url: "https://github.com/anthropics/claude-code/releases/tag/v2.1.358",
        title: "v2.1.358",
        summary: "Windows fix",
        image: "https://opengraph.githubassets.com/x.png",
        publishedAt: new Date("2026-12-24T10:00:00Z"),
      }),
    ]);
  });

  it("drops canary, beta and rc releases", () => {
    const xml = atom(
      ["v16.6.0-canary.3", "v17.0.0-rc.1", "v17.0.0-beta.2", "v16.5.3"]
        .map((t, i) => `<entry><title>${t}</title><link href="https://x.dev/${i}"/><updated>2026-12-1${i}T00:00:00Z</updated></entry>`)
        .join(""),
    );

    expect(parseFeed(xml, source).map((s) => s.title)).toEqual(["v16.5.3"]);
  });

  it("keeps previews with a preview label when the source allows them", () => {
    const xml = rss(`<item><title>Node.js 27.0.0-alpha.1</title><link>https://nodejs.org/a</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate></item>`);

    expect(parseFeed(xml, { ...source, previews: true })[0].label).toBe("preview");
    expect(parseFeed(xml, source)).toEqual([]);
  });

  it("keeps only titles that match the source's include filter", () => {
    const xml = atom(`
      <entry><title>ai@6.1.0</title><link href="https://x.dev/1"/><updated>2026-12-20T00:00:00Z</updated></entry>
      <entry><title>@ai-sdk/openai@3.0.2</title><link href="https://x.dev/2"/><updated>2026-12-20T00:00:00Z</updated></entry>`);

    expect(parseFeed(xml, { ...source, include: /^ai@/ }).map((s) => s.title)).toEqual(["ai@6.1.0"]);
  });

  it("puts the project name before a bare version title", () => {
    const xml = atom(`
      <entry><title>v2.1.358</title><link href="https://x.dev/1"/><updated>2026-12-24T00:00:00Z</updated></entry>
      <entry><title>Claude Code goes GA</title><link href="https://x.dev/2"/><updated>2026-12-23T00:00:00Z</updated></entry>`);

    expect(parseFeed(xml, { ...source, titlePrefix: "Claude Code" }).map((s) => s.title)).toEqual([
      "Claude Code v2.1.358",
      "Claude Code goes GA",
    ]);
  });

  it("labels stories from news sites as news", () => {
    const xml = rss(`<item><title>Story</title><link>https://news.example/1</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate></item>`);

    expect(parseFeed(xml, { ...source, kind: "news" })[0].label).toBe("news");
  });

  it("leaves the summary empty when the source's description is not a summary", () => {
    const xml = rss(`<item><title>Story</title><link>https://news.example/1</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate>
      <description>Article URL: https://news.example/1 Comments URL: https://hn.example/2</description></item>`);

    expect(parseFeed(xml, { ...source, summary: false })[0].summary).toBe("");
  });

  it("skips items without a title, a link or a valid date", () => {
    const xml = rss(`
      <item><link>https://x.dev/1</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>No link</title><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Bad date</title><link>https://x.dev/3</link><pubDate>someday</pubDate></item>`);

    expect(parseFeed(xml, source)).toEqual([]);
  });

  it("refuses links and images that are not http(s)", () => {
    const xml = rss(`
      <item><title>Bad</title><link>javascript:alert(1)</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Good</title><link>https://x.dev/ok</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate>
        <media:content url="data:image/png;base64,AAAA" medium="image" /></item>`);

    expect(parseFeed(xml, source)).toEqual([expect.objectContaining({ title: "Good", image: null })]);
  });

  it("shortens long summaries at a word boundary", () => {
    const xml = rss(`<item><title>Long</title><link>https://x.dev/l</link><pubDate>Tue, 23 Dec 2026 00:00:00 GMT</pubDate>
      <description>${"word ".repeat(100)}</description></item>`);

    const { summary } = parseFeed(xml, source)[0];
    expect(summary.length).toBeLessThanOrEqual(220);
    expect(summary.endsWith("word…")).toBe(true);
  });

  it("returns newest first and drops duplicate links", () => {
    const xml = rss(`
      <item><title>Old</title><link>https://x.dev/a</link><pubDate>Mon, 01 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>New</title><link>https://x.dev/b</link><pubDate>Mon, 22 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Old again</title><link>https://x.dev/a</link><pubDate>Mon, 01 Dec 2026 00:00:00 GMT</pubDate></item>`);

    expect(parseFeed(xml, source).map((s) => s.title)).toEqual(["New", "Old"]);
  });

  it("returns no stories for broken XML or a page that is not a feed", () => {
    expect(parseFeed("<rss><channel><item>", source)).toEqual([]);
    expect(parseFeed("<!doctype html><html><body>Not found</body></html>", source)).toEqual([]);
  });
});
