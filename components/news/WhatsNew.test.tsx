// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { StoryCard } from "@/lib/news/stories";
import { WhatsNew } from "./WhatsNew";

const auth = vi.hoisted(() => ({ status: "unauthenticated" }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: auth.status }) }));

const fetchMock = vi.fn();

beforeEach(() => {
  auth.status = "unauthenticated";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

let n = 0;
const stories = (count: number, community = "nextjs"): StoryCard[] =>
  Array.from({ length: count }, () => {
    n += 1;
    return {
      id: `6b3189b62ee0d33ea1${String(n).padStart(6, "0")}`,
      url: `https://example.com/${n}`,
      title: `${community} story ${n}`,
      summary: "",
      image: null,
      sourceName: community,
      topic: community,
      community,
      label: "official",
      publishedAt: "2026-12-20T00:00:00.000Z",
    };
  });

const joined = (slugs: string[]) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ slugs }), { status: 200 }));

// jsdom has no screen sizes, so the test checks the phone-only class.
const hiddenOnPhones = () =>
  screen.getAllByRole("listitem").filter((item) => item.className.includes("max-sm:hidden"));
const titles = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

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
});

describe("WhatsNew cards", () => {
  it("shows the comment count on a story's card", () => {
    const [first] = stories(1);
    render(<WhatsNew stories={[first]} commentCounts={{ [first.id]: 3 }} />);

    expect(screen.getByRole("link", { name: /3 comments/ })).toBeTruthy();
  });

  it("shows 9 stories at most", () => {
    render(<WhatsNew stories={stories(18)} />);

    expect(screen.getAllByRole("article")).toHaveLength(9);
  });
});

describe("Your stack", () => {
  it("is not asked for when nobody is signed in", () => {
    render(<WhatsNew stories={stories(3)} />);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Your stack" })).toBeNull();
  });

  it("opens on the stories of the communities the user joined", async () => {
    auth.status = "authenticated";
    joined(["ai"]);
    render(<WhatsNew stories={[...stories(2, "nextjs"), ...stories(2, "ai")]} />);

    const yourStack = await screen.findByRole("button", { name: "Your stack" });
    expect(yourStack.getAttribute("aria-pressed")).toBe("true");
    expect(titles().every((title) => title?.startsWith("ai story"))).toBe(true);
    expect(titles()).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "All" }));
    expect(titles()).toHaveLength(4);
  });

  it("stays on All when the user's communities have no news yet", async () => {
    auth.status = "authenticated";
    joined(["career"]);
    render(<WhatsNew stories={stories(3, "nextjs")} />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/users/me/communities", { cache: "no-store" }));
    expect(screen.queryByRole("button", { name: "Your stack" })).toBeNull();
    expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("invites a signed-in user who joined nothing to build a stack", async () => {
    auth.status = "authenticated";
    joined([]);
    render(<WhatsNew stories={stories(3)} />);

    const link = await screen.findByRole("link", { name: "Join communities" });
    expect(link.getAttribute("href")).toBe("/communities");
  });
});
