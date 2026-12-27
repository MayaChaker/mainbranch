const MAX_LENGTH = 70;
const FALLBACK = "post";

// "Next.js 16: what's new?" -> "next-js-16-what-s-new". Used once, when the post is created.
export function slugFromTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, MAX_LENGTH)
    .replace(/-+$/, "");
  return slug || FALLBACK;
}
