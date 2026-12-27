import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Community } from "@/models/Community";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { getProfileByUsername } from "./profiles";
import { listLatestPosts } from "./posts";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Community.init(), Membership.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([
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

async function createSara() {
  return User.create({
    email: "sara@example.com",
    name: "Sara Haddad",
    username: "sara",
    headline: "Frontend developer",
    bio: "I write about React.",
    skills: ["react", "typescript"],
    image: "/seed/avatars/sara.svg",
  });
}

async function createPost(authorId: mongoose.Types.ObjectId, communityId: mongoose.Types.ObjectId, title: string, day: number) {
  return Post.create({
    title,
    slug: title.toLowerCase().replaceAll(" ", "-"),
    excerpt: "A short summary of the post.",
    content: "Some content that is long enough.",
    authorId,
    communityId,
    topics: [],
    createdAt: new Date(2026, 10, day),
  });
}

describe("getProfileByUsername", () => {
  it("returns the public profile with post and community counts", async () => {
    const sara = await createSara();
    const react = await Community.create({ name: "React", slug: "react", description: "React community.", topics: [] });
    await Membership.create({ userId: sara._id, communityId: react._id });
    await createPost(sara._id, react._id, "First post", 1);
    await createPost(sara._id, react._id, "Second post", 2);

    const profile = await getProfileByUsername("sara");

    expect(profile).toMatchObject({
      id: sara._id.toString(),
      name: "Sara Haddad",
      username: "sara",
      headline: "Frontend developer",
      bio: "I write about React.",
      skills: ["react", "typescript"],
      image: "/seed/avatars/sara.svg",
      postCount: 2,
      communityCount: 1,
    });
    expect(profile?.joinedAt).toBeInstanceOf(Date);
  });

  it("never returns the email", async () => {
    await createSara();
    const profile = await getProfileByUsername("sara");
    expect(profile).not.toHaveProperty("email");
  });

  it("finds the user whatever the case of the username", async () => {
    await createSara();
    expect(await getProfileByUsername("SARA")).not.toBeNull();
  });

  it("returns null for an unknown or invalid username", async () => {
    expect(await getProfileByUsername("nobody")).toBeNull();
    expect(await getProfileByUsername("$ne")).toBeNull();
  });

  it("falls back to the username when the user has no name", async () => {
    await User.create({ email: "anon@example.com", username: "anon-dev" });
    const profile = await getProfileByUsername("anon-dev");
    expect(profile).toMatchObject({ name: "anon-dev", headline: "", bio: "", skills: [], image: null, postCount: 0, communityCount: 0 });
  });
});

describe("listLatestPosts by author", () => {
  it("returns only that author's posts, newest first", async () => {
    const sara = await createSara();
    const omar = await User.create({ email: "omar@example.com", name: "Omar", username: "omar" });
    const react = await Community.create({ name: "React", slug: "react", description: "React community.", topics: [] });
    await createPost(sara._id, react._id, "Old post", 1);
    await createPost(omar._id, react._id, "Omar post", 2);
    await createPost(sara._id, react._id, "New post", 3);

    const posts = await listLatestPosts(10, { authorId: sara._id.toString() });

    expect(posts.map((post) => post.title)).toEqual(["New post", "Old post"]);
  });
});
