import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Bookmark } from "@/models/Bookmark";
import { Community } from "@/models/Community";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { RECENT_LIMIT, getDashboard } from "./dashboard";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Bookmark.init(), Community.init(), Membership.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([
    Bookmark.deleteMany({}),
    Community.deleteMany({}),
    Membership.deleteMany({}),
    Post.deleteMany({}),
    User.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function createPost(authorId: mongoose.Types.ObjectId, communityId: mongoose.Types.ObjectId, index: number) {
  return Post.create({
    title: `Post ${index}`,
    slug: `post-${index}`,
    excerpt: "A short summary of the post.",
    content: "Some content that is long enough.",
    authorId,
    communityId,
    topics: [],
    createdAt: new Date(2026, 10, index),
  });
}

describe("getDashboard", () => {
  it("collects the user's counts, recent posts, communities and bookmarks", async () => {
    const maya = await User.create({ email: "maya@example.com", name: "Maya", username: "maya", bio: "" });
    const sara = await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
    const react = await Community.create({ name: "React", slug: "react", description: "React community.", topics: [] });
    await Membership.create({ userId: maya._id, communityId: react._id });

    for (let i = 1; i <= RECENT_LIMIT + 1; i++) await createPost(maya._id, react._id, i);
    const saraPost = await createPost(sara._id, react._id, 20);
    await Bookmark.create({ userId: maya._id, postId: saraPost._id });

    const dashboard = await getDashboard(maya._id.toString());

    expect(dashboard?.counts).toEqual({ communities: 1, posts: RECENT_LIMIT + 1, bookmarks: 1 });
    expect(dashboard?.recentPosts).toHaveLength(RECENT_LIMIT);
    expect(dashboard?.recentPosts[0].title).toBe(`Post ${RECENT_LIMIT + 1}`);
    expect(dashboard?.communities.map((community) => community.slug)).toEqual(["react"]);
    expect(dashboard?.recentBookmarks.map((post) => post.title)).toEqual(["Post 20"]);
    expect(dashboard?.profile).toMatchObject({ name: "Maya", username: "maya", isComplete: false });
  });

  it("marks the profile complete once the bio is filled", async () => {
    const maya = await User.create({ email: "maya@example.com", name: "Maya", username: "maya", bio: "I build things." });
    const dashboard = await getDashboard(maya._id.toString());

    expect(dashboard?.profile.isComplete).toBe(true);
    expect(dashboard?.counts).toEqual({ communities: 0, posts: 0, bookmarks: 0 });
  });

  it("returns null when the user no longer exists", async () => {
    expect(await getDashboard(new mongoose.Types.ObjectId().toString())).toBeNull();
  });
});
