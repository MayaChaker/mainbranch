import { describe, expect, it } from "vitest";
import { slugFromTitle } from "./slug";

describe("slugFromTitle", () => {
  it.each([
    ["Why Server Components changed how I fetch data", "why-server-components-changed-how-i-fetch-data"],
    ["  Next.js 16: what's new?  ", "next-js-16-what-s-new"],
    ["C++ & Rust", "c-rust"],
  ])("turns %j into %j", (title, slug) => {
    expect(slugFromTitle(title)).toBe(slug);
  });

  it("falls back to post when nothing is left", () => {
    expect(slugFromTitle("مرحبا")).toBe("post");
  });

  it("keeps slugs short and without a trailing dash", () => {
    const slug = slugFromTitle("a ".repeat(60) + "end");
    expect(slug.length).toBeLessThanOrEqual(70);
    expect(slug.endsWith("-")).toBe(false);
  });
});
