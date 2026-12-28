import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Community } from "@/models/Community";
import { Post } from "@/models/Post";
import { Story } from "@/models/Story";
import { User } from "@/models/User";
import { searchAll, SEARCH_LIMIT } from "./search";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Community.init(), Post.init(), Story.init(), User.init()]);

  const react = await Community.create({ name: "React", slug: "react", description: "Components and hooks." });
  await Community.create({ name: "Python", slug: "python", description: "Scripts and data." });
  const author = await User.create({ email: "sara@example.com", name: "Sara Haddad", username: "sara-codes", bio: "React developer" });
  await User.create({ email: "nobody@example.com", name: "React Fan" }); // no username: no profile page yet
  await User.create({ email: "omar@example.com", name: "Omar", username: "omar-py" });

  for (let i = 1; i <= SEARCH_LIMIT + 2; i++) {
    await Post.create({
      title: `Hooks lesson ${i}`,
      slug: `hooks-lesson-${i}`,
      excerpt: "useEffect explained.",
      content: "Body",
      topics: ["react"],
      communityId: react._id,
      authorId: author._id,
      createdAt: new Date(2026, 10, i),
    });
  }
  await Story.create({
    url: "https://react.dev/blog/react-20",
    title: "React 20 is out",
    summary: "New hooks for forms.",
    sourceId: "react-blog",
    sourceName: "React",
    topic: "react",
    community: "react",
    label: "official",
    publishedAt: new Date(2026, 11, 20),
  });
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

describe("searchAll", () => {
  it("finds posts, news, communities and people in one search", async () => {
    const result = await searchAll("react");

    expect(result.stories.map((s) => s.title)).toEqual(["React 20 is out"]);
    expect(result.communities.map((c) => c.slug)).toEqual(["react"]);
    expect(result.people.map((p) => p.username)).toEqual(["sara-codes"]);
  });

  it("shows the newest posts first, a few at most, with the full count", async () => {
    const result = await searchAll("hooks");

    expect(result.posts.items).toHaveLength(SEARCH_LIMIT);
    expect(result.posts.items[0].title).toBe(`Hooks lesson ${SEARCH_LIMIT + 2}`);
    expect(result.posts.total).toBe(SEARCH_LIMIT + 2);
    expect(result.stories.map((s) => s.title)).toEqual(["React 20 is out"]);
  });

  it("matches people by name, username or bio, ignoring case, and never shows emails", async () => {
    const byName = await searchAll("HADDAD");
    const byUsername = await searchAll("omar-py");

    expect(byName.people).toEqual([{ id: expect.any(String), name: "Sara Haddad", username: "sara-codes", image: null, bio: "React developer" }]);
    expect(byUsername.people.map((p) => p.username)).toEqual(["omar-py"]);
    expect(JSON.stringify(byName)).not.toContain("@example.com");
  });

  it("treats the query as plain text, not a pattern", async () => {
    const result = await searchAll(".*");

    expect(result.posts.total).toBe(0);
    expect(result.stories).toEqual([]);
    expect(result.communities).toEqual([]);
    expect(result.people).toEqual([]);
  });
});
