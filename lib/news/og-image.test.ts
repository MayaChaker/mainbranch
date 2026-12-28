import { describe, expect, it } from "vitest";
import { findOgImage } from "./og-image";

const page = (head: string) => `<!doctype html><html><head>${head}</head><body></body></html>`;

describe("findOgImage", () => {
  it("reads og:image", () => {
    const html = page(`<meta property="og:image" content="https://nextjs.org/og.png">`);
    expect(findOgImage(html, "https://nextjs.org/blog/x")).toBe("https://nextjs.org/og.png");
  });

  it("accepts the attributes in any order and twitter:image as a fallback", () => {
    expect(findOgImage(page(`<meta content="https://a.dev/1.png" property="og:image" />`), "https://a.dev/")).toBe("https://a.dev/1.png");
    expect(findOgImage(page(`<meta name="twitter:image" content="https://a.dev/2.png">`), "https://a.dev/")).toBe("https://a.dev/2.png");
  });

  it("resolves a relative image against the page address", () => {
    const html = page(`<meta property="og:image" content="/static/og.png">`);
    expect(findOgImage(html, "https://blog.python.org/2026/12/post.html")).toBe("https://blog.python.org/static/og.png");
  });

  it("decodes &amp; in the image address", () => {
    const html = page(`<meta property="og:image" content="https://img.dev/a?w=1200&amp;h=630">`);
    expect(findOgImage(html, "https://img.dev/")).toBe("https://img.dev/a?w=1200&h=630");
  });

  it("returns null when there is no image or it is not http(s)", () => {
    expect(findOgImage(page(`<title>No image</title>`), "https://a.dev/")).toBeNull();
    expect(findOgImage(page(`<meta property="og:image" content="javascript:alert(1)">`), "https://a.dev/")).toBeNull();
  });
});
