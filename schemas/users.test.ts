import { describe, expect, it } from "vitest";
import { PROFILE_LIMITS, profileUpdateSchema } from "./users";

describe("profileUpdateSchema", () => {
  it("accepts a full, valid profile and cleans it", () => {
    const result = profileUpdateSchema.safeParse({
      name: "  Maya Chaker ",
      username: "Maya-Dev",
      headline: "Full-stack developer",
      bio: "I build MainBranch.",
      skills: ["react", "nextjs", "react"],
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: "Maya Chaker",
      username: "maya-dev",
      headline: "Full-stack developer",
      bio: "I build MainBranch.",
      skills: ["react", "nextjs"],
    });
  });

  it("accepts a change to one field only", () => {
    expect(profileUpdateSchema.safeParse({ bio: "" }).success).toBe(true);
  });

  it("refuses an empty change", () => {
    expect(profileUpdateSchema.safeParse({}).success).toBe(false);
  });

  it.each(["ab", "has space", "under_score", "a".repeat(21), "émile"])("refuses the username %j", (username) => {
    expect(profileUpdateSchema.safeParse({ username }).success).toBe(false);
  });

  it("refuses a name that is too short", () => {
    expect(profileUpdateSchema.safeParse({ name: " a " }).success).toBe(false);
  });

  it("refuses a bio over the limit and unknown skills", () => {
    expect(profileUpdateSchema.safeParse({ bio: "x".repeat(PROFILE_LIMITS.bio + 1) }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ skills: ["cobol"] }).success).toBe(false);
  });

  it("refuses too many skills", () => {
    const skills = ["html", "css", "tailwind", "javascript", "typescript", "react", "nextjs", "vue", "nodejs", "express", "python"];
    expect(skills.length).toBeGreaterThan(PROFILE_LIMITS.skills);
    expect(profileUpdateSchema.safeParse({ skills }).success).toBe(false);
  });

  it("ignores fields it does not know, like another user's id", () => {
    const result = profileUpdateSchema.safeParse({ bio: "Hi there.", userId: "665f00000000000000000001", email: "x@example.com" });
    expect(result.data).toEqual({ bio: "Hi there." });
  });
});
