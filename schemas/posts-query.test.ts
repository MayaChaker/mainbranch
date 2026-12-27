import { describe, expect, it } from "vitest";
import { postsQuerySchema } from "./posts-query";

const parse = (input: Record<string, unknown>) => postsQuerySchema.safeParse(input);

describe("postsQuerySchema", () => {
  it("uses page 1 and no filters by default", () => {
    expect(parse({}).data).toEqual({ page: 1 });
  });

  it("keeps a valid search, topic, community and page", () => {
    expect(parse({ search: "  hooks ", topic: "react", community: "react", page: "2" }).data).toEqual({
      search: "hooks",
      topic: "react",
      community: "react",
      page: 2,
    });
  });

  it("treats empty values as no filter", () => {
    expect(parse({ search: " ", topic: "", community: "" }).data).toEqual({ page: 1 });
  });

  it.each([
    ["an unknown topic", { topic: "cobol" }],
    ["a community slug with spaces", { community: "react native" }],
    ["a search that is too long", { search: "a".repeat(51) }],
    ["page 0", { page: "0" }],
  ])("refuses %s", (_label, input) => {
    expect(parse(input).success).toBe(false);
  });
});
