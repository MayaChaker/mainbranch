import { safeUrl } from "./parse";

const META_TAG = /<meta\b[^>]*>/gi;

// The share image a page declares for itself: og:image, else twitter:image.
// This is the picture the source chose for the story.
export function findOgImage(html: string, pageUrl: string): string | null {
  const found: Record<string, string> = {};

  for (const tag of html.match(META_TAG) ?? []) {
    const key = attribute(tag, "property") ?? attribute(tag, "name");
    const content = attribute(tag, "content");
    if (key && content && !(key.toLowerCase() in found)) found[key.toLowerCase()] = content;
  }

  const raw = found["og:image"] ?? found["og:image:url"] ?? found["twitter:image"];
  if (!raw) return null;

  try {
    return safeUrl(new URL(raw.replace(/&amp;/g, "&"), pageUrl).href);
  } catch {
    return null;
  }
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
  return match ? (match[2] ?? match[3]) : null;
}
