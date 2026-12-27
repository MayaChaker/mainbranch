import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "./Markdown";

const render = (source: string) => renderToStaticMarkup(<Markdown source={source} />);

describe("Markdown", () => {
  it("renders headings, lists and code blocks", () => {
    const html = render("## Title\n\n- one\n\n```ts\nconst a = 1;\n```");

    expect(html).toContain("<h2");
    expect(html).toContain("<li>one</li>");
    expect(html).toContain("<code");
    expect(html).toContain("const a = 1;");
  });

  it("shows raw HTML as text instead of running it", () => {
    const html = render('<script>alert("x")</script><img src=x onerror="alert(1)">');

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onerror=");
  });

  it("removes javascript: links", () => {
    const html = render("[click](javascript:alert(1))");

    expect(html).not.toContain("javascript:");
  });

  it("opens outside links in a new tab without leaking the page", () => {
    const html = render("[docs](https://nextjs.org)");

    expect(html).toContain('href="https://nextjs.org"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain('target="_blank"');
  });
});
