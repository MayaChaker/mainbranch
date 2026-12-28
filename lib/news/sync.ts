import { Story } from "@/models/Story";
import { findOgImage } from "./og-image";
import { parseFeed, type ParsedStory } from "./parse";
import { NEWS_SOURCES, type NewsSource } from "./sources";

export type FetchText = (url: string) => Promise<string>;

export type SyncResult = { saved: number; failed: string[] };

// A slow site must not hold up the whole sync.
const TIMEOUT_MS = 10_000;
// The <head> with the og:image is near the top; no need to keep a whole page.
const PAGE_MAX_CHARS = 300_000;

// Reads every source and saves its newest stories. A source that fails is
// listed in `failed`; the others are still saved. Call connectDB() first.
export async function syncNews({
  sources = NEWS_SOURCES,
  fetchText = fetchFromWeb,
  perSource = 5,
}: { sources?: NewsSource[]; fetchText?: FetchText; perSource?: number } = {}): Promise<SyncResult> {
  const results = await Promise.allSettled(
    sources.map(async (source) => parseFeed(await fetchText(source.url), source).slice(0, perSource)),
  );

  const failed: string[] = [];
  const found: { story: ParsedStory; source: NewsSource }[] = [];
  results.forEach((result, i) => {
    if (result.status === "rejected") failed.push(sources[i].id);
    else for (const story of result.value) found.push({ story, source: sources[i] });
  });

  if (found.length === 0) return { saved: 0, failed };

  // Images we already have, so a story's page is fetched only once.
  const saved = await Story.find({ url: { $in: found.map((f) => f.story.url) } }, { url: 1, image: 1 }).lean();
  const knownImage = new Map(saved.map((s) => [s.url, s.image ?? null]));

  const images = await Promise.all(
    found.map(async ({ story, source }) =>
      story.image ??
      knownImage.get(story.url) ??
      (sameSite(story.url, source.url) ? await pageImage(story.url, fetchText) : null),
    ),
  );

  await Story.bulkWrite(
    found.map(({ story, source }, i) => ({
      updateOne: {
        filter: { url: story.url },
        update: {
          $set: {
            title: story.title,
            summary: story.summary,
            image: images[i],
            label: story.label,
            publishedAt: story.publishedAt,
            sourceId: source.id,
            sourceName: source.name,
            topic: source.topic,
            community: source.community,
          },
        },
        upsert: true,
      },
    })),
  );

  return { saved: found.length, failed };
}

// We only open a story's page when it is on the feed's own site (nextjs.org,
// blog.nextjs.org…). A news feed like HN links anywhere, and fetching any
// address it gives would let a stranger make our server call internal
// addresses (SSRF).
function sameSite(pageUrl: string, feedUrl: string): boolean {
  const site = (host: string) => host.split(".").slice(-2).join(".");
  try {
    const page = new URL(pageUrl);
    return page.protocol === "https:" && site(page.hostname) === site(new URL(feedUrl).hostname);
  } catch {
    return false;
  }
}

async function pageImage(url: string, fetchText: FetchText): Promise<string | null> {
  try {
    return findOgImage((await fetchText(url)).slice(0, PAGE_MAX_CHARS), url);
  } catch {
    return null;
  }
}

async function fetchFromWeb(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; MainBranch news reader)" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}
