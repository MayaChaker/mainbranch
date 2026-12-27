import { describe, expect, it } from "vitest";
import { postInputSchema, postUpdateSchema } from "./posts";

const valid = {
  title: "Caching in Next.js",
  excerpt: "What the cache keeps and when it forgets.",
  content: "## Cache\n\nThe cache keeps rendered pages for a while.",
  communityId: "665f00000000000000000001",
  topics: ["nextjs", "react"],
};

describe("postInputSchema", () => {
  it("accepts a valid post and trims the text", () => {
    const result = postInputSchema.parse({ ...valid, title: "  Caching in Next.js  " });
    expect(result.title).toBe("Caching in Next.js");
    expect(result.coverImage).toBeUndefined();
  });

  it.each([
    ["a short title", { title: "Hi" }],
    ["a short summary", { excerpt: "Short" }],
    ["short content", { content: "Too short" }],
    ["a bad community id", { communityId: "react" }],
    ["an unknown topic", { topics: ["cobol"] }],
    ["more than five topics", { topics: ["react", "nextjs", "typescript", "css", "html", "git"] }],
    ["a cover that is not https", { coverImage: "http://example.com/a.jpg" }],
    ["a javascript: cover", { coverImage: "javascript:alert(1)" }],
  ])("refuses %s", (_label, change) => {
    expect(postInputSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });

  it("removes repeated topics and accepts an https cover", () => {
    const result = postInputSchema.parse({ ...valid, topics: ["react", "react"], coverImage: "https://images.unsplash.com/photo-1" });
    expect(result.topics).toEqual(["react"]);
    expect(result.coverImage).toBe("https://images.unsplash.com/photo-1");
  });

  it("treats an empty cover as no cover", () => {
    expect(postInputSchema.parse({ ...valid, coverImage: "" }).coverImage).toBeUndefined();
  });
});

describe("postUpdateSchema", () => {
  it("accepts a partial change but never a new author or community", () => {
    const result = postUpdateSchema.parse({ title: "A better title", authorId: "x", communityId: "y" });
    expect(result).toEqual({ title: "A better title" });
  });

  it("refuses an empty change", () => {
    expect(postUpdateSchema.safeParse({}).success).toBe(false);
  });
});
