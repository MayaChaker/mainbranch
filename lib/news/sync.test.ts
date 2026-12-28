import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Story } from "@/models/Story";
import type { NewsSource } from "./sources";
import { syncNews, type FetchText } from "./sync";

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

const next: NewsSource = { id: "nextjs-blog", name: "Next.js", url: "https://nextjs.org/feed.xml", topic: "nextjs", community: "nextjs", kind: "official" };
const react: NewsSource = { id: "react-blog", name: "React", url: "https://react.dev/rss.xml", topic: "react", community: "react", kind: "official" };

const item = (title: string, link: string, day: number, extra = "") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${new Date(Date.UTC(2026, 11, day)).toUTCString()}</pubDate><description>About ${title}</description>${extra}</item>`;
const rss = (items: string[]) => `<?xml version="1.0"?><rss version="2.0"><channel><title>x</title>${items.join("")}</channel></rss>`;
const ogPage = (image: string) => `<html><head><meta property="og:image" content="${image}"></head></html>`;

// A fake web: each address answers with its text, or fails when missing.
function fakeWeb(pages: Record<string, string>) {
  const calls: string[] = [];
  const fetchText: FetchText = async (url) => {
    calls.push(url);
    if (!(url in pages)) throw new Error(`offline: ${url}`);
    return pages[url];
  };
  return { fetchText, calls };
}

describe("syncNews", () => {
  it("saves the newest stories of each source with their source details", async () => {
    const web = fakeWeb({
      [next.url]: rss([item("One", "https://nextjs.org/1", 1), item("Two", "https://nextjs.org/2", 2), item("Three", "https://nextjs.org/3", 3)]),
      [react.url]: rss([item("React 19.3", "https://react.dev/19-3", 5)]),
    });

    const result = await syncNews({ sources: [next, react], fetchText: web.fetchText, perSource: 2 });

    expect(result).toEqual({ saved: 3, failed: [] });
    const stories = await Story.find().sort({ publishedAt: -1 }).lean();
    expect(stories.map((s) => s.title)).toEqual(["React 19.3", "Three", "Two"]);
    expect(stories[1]).toMatchObject({
      url: "https://nextjs.org/3",
      summary: "About Three",
      sourceId: "nextjs-blog",
      sourceName: "Next.js",
      topic: "nextjs",
      community: "nextjs",
      label: "official",
    });
  });

  it("updates a story it already has instead of saving it twice", async () => {
    await syncNews({ sources: [next], fetchText: fakeWeb({ [next.url]: rss([item("Draft title", "https://nextjs.org/1", 1)]) }).fetchText });
    await syncNews({ sources: [next], fetchText: fakeWeb({ [next.url]: rss([item("Final title", "https://nextjs.org/1", 1)]) }).fetchText });

    const stories = await Story.find().lean();
    expect(stories).toHaveLength(1);
    expect(stories[0].title).toBe("Final title");
  });

  it("keeps going when one source fails, and reports it", async () => {
    const web = fakeWeb({ [react.url]: rss([item("React 19.3", "https://react.dev/19-3", 5)]) });

    const result = await syncNews({ sources: [next, react], fetchText: web.fetchText });

    expect(result).toEqual({ saved: 1, failed: ["nextjs-blog"] });
  });

  it("takes the image from the story's page when the feed has none", async () => {
    const web = fakeWeb({
      [next.url]: rss([item("One", "https://nextjs.org/1", 1)]),
      "https://nextjs.org/1": ogPage("https://nextjs.org/og/1.png"),
    });

    await syncNews({ sources: [next], fetchText: web.fetchText });

    expect((await Story.findOne().lean())?.image).toBe("https://nextjs.org/og/1.png");
  });

  it("does not fetch the page again for a story that already has an image", async () => {
    const pages = {
      [next.url]: rss([item("One", "https://nextjs.org/1", 1)]),
      "https://nextjs.org/1": ogPage("https://nextjs.org/og/1.png"),
    };
    await syncNews({ sources: [next], fetchText: fakeWeb(pages).fetchText });

    const second = fakeWeb(pages);
    await syncNews({ sources: [next], fetchText: second.fetchText });

    expect(second.calls).toEqual([next.url]);
    expect((await Story.findOne().lean())?.image).toBe("https://nextjs.org/og/1.png");
  });

  it("saves the story without an image when its page cannot be read", async () => {
    const web = fakeWeb({ [next.url]: rss([item("One", "https://nextjs.org/1", 1)]) });

    const result = await syncNews({ sources: [next], fetchText: web.fetchText });

    expect(result).toEqual({ saved: 1, failed: [] });
    expect((await Story.findOne().lean())?.image).toBeNull();
  });

  it("only opens story pages on the source's own site", async () => {
    const hn: NewsSource = { id: "hn", name: "Hacker News", url: "https://hnrss.org/frontpage", topic: "ai", community: "ai", kind: "news" };
    const web = fakeWeb({
      [hn.url]: rss([item("Internal", "http://169.254.169.254/latest", 1), item("Some site", "https://random.example/post", 2)]),
      [next.url]: rss([item("Sub", "https://blog.nextjs.org/1", 3)]),
      "https://blog.nextjs.org/1": ogPage("https://nextjs.org/og/sub.png"),
    });

    await syncNews({ sources: [hn, next], fetchText: web.fetchText });

    expect(web.calls.sort()).toEqual(["https://blog.nextjs.org/1", hn.url, next.url].sort());
    expect(await Story.countDocuments({ image: null })).toBe(2);
  });

  it("uses the feed's image without fetching the page", async () => {
    const web = fakeWeb({
      [next.url]: rss([item("One", "https://nextjs.org/1", 1, `<enclosure url="https://cdn.dev/1.png" type="image/png" />`)]),
    });

    await syncNews({ sources: [next], fetchText: web.fetchText });

    expect(web.calls).toEqual([next.url]);
    expect((await Story.findOne().lean())?.image).toBe("https://cdn.dev/1.png");
  });
});
