import { describe, expect, it } from "vitest";
import { commentInputSchema, MAX_COMMENT_LENGTH } from "./comments";

describe("commentInputSchema", () => {
  it("accepts a comment and trims it", () => {
    expect(commentInputSchema.parse({ content: "  Nice post  " })).toEqual({ content: "Nice post" });
  });

  it.each([
    ["an empty comment", ""],
    ["only spaces", "   "],
    ["a comment that is too long", "a".repeat(MAX_COMMENT_LENGTH + 1)],
  ])("refuses %s", (_label, content) => {
    expect(commentInputSchema.safeParse({ content }).success).toBe(false);
  });

  it("refuses a body without content", () => {
    expect(commentInputSchema.safeParse({}).success).toBe(false);
  });
});
