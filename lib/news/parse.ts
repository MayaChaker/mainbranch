import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { NewsSource } from "./sources";

export type StoryLabel = "official" | "news" | "preview";

export type ParsedStory = {
  url: string;
  title: string;
  summary: string;
  image: string | null;
  publishedAt: Date;
  label: StoryLabel;
};

const SUMMARY_MAX = 220;

// A version with a pre-release tag: 16.6.0-canary.3, 27.0.0-alpha.1, v17.0.0-rc.1.
// Only versions match, so a blog title like "A preview of…" is kept.
const PRERELEASE = /\d+\.\d+(?:\.\d+)?-?(?:canary|alpha|beta|rc|next|nightly|dev)\b/i;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  // Keep every value a string: a title like "2026" must not become a number.
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) => name === "item" || name === "entry",
});

type Node = Record<string, unknown>;

// Turns RSS 2.0 or Atom XML into stories. A broken or unknown feed gives [],
// so one bad source never stops the others.
export function parseFeed(xml: string, source: NewsSource): ParsedStory[] {
  if (XMLValidator.validate(xml) !== true) return [];

  let doc: Node;
  try {
    doc = parser.parse(xml) as Node;
  } catch {
    return [];
  }

  const rss = (doc.rss as Node | undefined)?.channel as Node | undefined;
  const atom = doc.feed as Node | undefined;
  const nodes = (rss?.item ?? atom?.entry ?? []) as Node[];

  const seen = new Set<string>();
  const stories: ParsedStory[] = [];

  for (const node of nodes) {
    const story = toStory(node, source);
    if (!story || seen.has(story.url)) continue;
    seen.add(story.url);
    stories.push(story);
  }

  return stories.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
}

function toStory(node: Node, source: NewsSource): ParsedStory | null {
  const rawTitle = cleanText(text(node.title));
  const title = source.titlePrefix && /^v?\d/.test(rawTitle) ? `${source.titlePrefix} ${rawTitle}` : rawTitle;
  const url = safeUrl(linkOf(node));
  const publishedAt = new Date(text(node.pubDate ?? node.published ?? node.updated ?? node["dc:date"]));

  if (!title || !url || Number.isNaN(publishedAt.getTime())) return null;
  if (source.include && !source.include.test(title)) return null;

  const isPreview = PRERELEASE.test(title);
  if (isPreview && !source.previews) return null;

  const html = text(node.description ?? node.summary ?? node.content ?? node["content:encoded"]);

  return {
    url,
    title,
    summary: source.summary === false ? "" : shorten(cleanText(html)),
    image: imageOf(node, html),
    publishedAt,
    label: isPreview ? "preview" : source.kind,
  };
}

// A node's text, whether the parser gave a plain string or { "#text": … }.
function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return text(value[0]);
  if (value && typeof value === "object") return text((value as Node)["#text"]);
  return "";
}

// RSS: <link>url</link>. Atom: <link href> and, if there are several, the
// rel="alternate" one (or the one with no rel).
function linkOf(node: Node): string {
  const link = node.link;
  if (typeof link === "string") return link;
  const links = (Array.isArray(link) ? link : [link]).filter(Boolean) as Node[];
  const best = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
  return best ? String(best["@_href"] ?? text(best)) : "";
}

function imageOf(node: Node, html: string): string | null {
  const candidates: unknown[] = [];
  for (const key of ["media:thumbnail", "media:content", "enclosure"]) {
    const value = node[key];
    for (const item of Array.isArray(value) ? value : [value]) {
      if (!item || typeof item !== "object") continue;
      const type = String((item as Node)["@_type"] ?? "");
      if (type && !type.startsWith("image/")) continue;
      candidates.push((item as Node)["@_url"]);
    }
  }
  candidates.push(/<img[^>]+src=["']([^"']+)["']/i.exec(html)?.[1]);

  for (const candidate of candidates) {
    const url = safeUrl(typeof candidate === "string" ? candidate : "");
    if (url) return url;
  }
  return null;
}

// Only http(s). A feed could hold javascript: or data: links, and these end up
// in an href or src on our page.
export function safeUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

// HTML to plain text: we never render feed HTML, only text.
function cleanText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ ([.,!?;:])/g, "$1");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function shorten(value: string): string {
  if (value.length <= SUMMARY_MAX) return value;
  const cut = value.slice(0, SUMMARY_MAX - 1);
  const space = cut.lastIndexOf(" ");
  return (space > 0 ? cut.slice(0, space) : cut).replace(/[\s.,;:]+$/, "") + "…";
}
