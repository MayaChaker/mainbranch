import type { StoryLabel } from "@/lib/news/parse";

// Shared by the home cards (client) and the story page (server).
export const STORY_LABELS: Record<StoryLabel, { text: string; className: string }> = {
  official: { text: "Official", className: "border-accent text-accent-text" },
  preview: { text: "Preview", className: "border-[#5C4A22] text-[#E5C07B]" },
  news: { text: "News", className: "border-border-strong text-text-muted" },
};

// Same text on the server and in the browser, whatever their time zones.
export const STORY_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
// With the year, for lists that mix old and new stories (search results).
export const STORY_DATE_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const STORY_DATE_LONG = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
