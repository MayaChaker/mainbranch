import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Community } from "@/models/Community";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import type { Topic } from "@/constants/topics";
import { listPosts, POSTS_PAGE_SIZE } from "./posts";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Community.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Community.deleteMany({}), Post.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function seed() {
  const react = await Community.create({ name: "React", slug: "react", description: "R." });
  const python = await Community.create({ name: "Python", slug: "python", description: "P." });
  const author = await User.create({ email: "a@example.com", name: "Sara" });
  const make = (title: string, excerpt: string, topics: Topic[], community: typeof react, day: number) =>
    Post.create({
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      excerpt,
      content: "Body",
      topics,
      communityId: community._id,
      authorId: author._id,
      createdAt: new Date(2026, 10, day),
    });
  await make("Hooks in depth", "useEffect and friends.", ["react"], react, 1);
  await make("Next.js caching", "How the cache works.", ["nextjs", "react"], react, 2);
  await make("Django forms", "Validating input in Django.", ["python", "django"], python, 3);
}

const titles = (items: { title: string }[]) => items.map((p) => p.title);

describe("listPosts", () => {
  it("lists every post, newest first", async () => {
    await seed();
    const result = await listPosts({ page: 1 });
    expect(titles(result.items)).toEqual(["Django forms", "Next.js caching", "Hooks in depth"]);
    expect(result).toMatchObject({ total: 3, page: 1, totalPages: 1 });
  });

  it("searches the title and the excerpt, ignoring case", async () => {
    await seed();
    expect(titles((await listPosts({ search: "HOOKS", page: 1 })).items)).toEqual(["Hooks in depth"]);
    expect(titles((await listPosts({ search: "cache works", page: 1 })).items)).toEqual(["Next.js caching"]);
  });

  it("treats regex characters in the search as plain text", async () => {
    await seed();
    expect((await listPosts({ search: ".*", page: 1 })).items).toEqual([]);
    expect(titles((await listPosts({ search: "next.js", page: 1 })).items)).toEqual(["Next.js caching"]);
  });

  it("filters by topic and by community, and combines filters", async () => {
    await seed();
    expect(titles((await listPosts({ topic: "react", page: 1 })).items)).toEqual(["Next.js caching", "Hooks in depth"]);
    expect(titles((await listPosts({ community: "python", page: 1 })).items)).toEqual(["Django forms"]);
    expect(titles((await listPosts({ community: "react", search: "hooks", page: 1 })).items)).toEqual(["Hooks in depth"]);
  });

  it("returns nothing for a community that does not exist", async () => {
    await seed();
    expect(await listPosts({ community: "cobol", page: 1 })).toMatchObject({ items: [], total: 0 });
  });

  it("splits the list into pages", async () => {
    const community = await Community.create({ name: "React", slug: "react", description: "R." });
    const authorId = new mongoose.Types.ObjectId();
    for (let i = 0; i <= POSTS_PAGE_SIZE; i++) {
      await Post.create({ title: `Post ${i}`, slug: `post-${i}`, excerpt: "E.", content: "C", communityId: community._id, authorId, createdAt: new Date(2026, 0, i + 1) });
    }
    const second = await listPosts({ page: 2 });
    expect(titles(second.items)).toEqual(["Post 0"]);
    expect(second).toMatchObject({ page: 2, totalPages: 2, total: POSTS_PAGE_SIZE + 1 });
  });
});
