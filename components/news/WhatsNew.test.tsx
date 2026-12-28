// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { StoryCard } from "@/lib/news/stories";
import { WhatsNew } from "./WhatsNew";

afterEach(cleanup);

const stories = (count: number): StoryCard[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `6b3189b62ee0d33ea19158${String(i).padStart(2, "0")}`,
    url: `https://nextjs.org/blog/${i}`,
    title: `Story ${i + 1}`,
    summary: "",
    image: null,
    sourceName: "Next.js Blog",
    topic: "nextjs",
    community: "nextjs",
    label: "official",
    publishedAt: "2026-12-20T00:00:00.000Z",
  }));

// jsdom has no screen sizes, so the test checks the phone-only class.
const hiddenOnPhones = () =>
  screen.getAllByRole("listitem").filter((item) => item.className.includes("max-sm:hidden"));

describe("WhatsNew on phones", () => {
  it("shows the first 4 stories and a Show more button", async () => {
    render(<WhatsNew stories={stories(9)} />);

    expect(hiddenOnPhones()).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: "Show 5 more stories" }));

    expect(hiddenOnPhones()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /more stories/ })).toBeNull();
  });

  it("has no Show more button with 4 stories or fewer", () => {
    render(<WhatsNew stories={stories(4)} />);

    expect(hiddenOnPhones()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /more stories/ })).toBeNull();
  });

  it("shows the comment count on a story's card", () => {
    const [first] = stories(1);
    render(<WhatsNew stories={[first]} commentCounts={{ [first.id]: 3 }} />);

    expect(screen.getByRole("link", { name: /3 comments/ })).toBeTruthy();
  });
});
