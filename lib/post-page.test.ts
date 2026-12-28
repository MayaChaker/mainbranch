import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { Community } from "@/models/Community";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { getPostBySlug } from "./posts";
import { addComment, deleteComment, listComments } from "./comments";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), Community.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Comment.deleteMany({}), Community.deleteMany({}), Post.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function setup() {
  const community = await Community.create({ name: "React", slug: "react", description: "React." });
  const author = await User.create({
    email: "sara@example.com",
    name: "Sara Khalil",
    username: "sara-khalil",
    headline: "Frontend developer",
    image: "/seed/avatars/sara.svg",
  });
  const reader = await User.create({ email: "omar@example.com", name: "Omar Saad" });
  const post = await Post.create({
    title: "Hooks",
    slug: "hooks",
    excerpt: "About hooks.",
    content: "## Hooks\n\nUse them well.",
    topics: ["react"],
    coverImage: "/seed/covers/hooks.jpg",
    communityId: community._id,
    authorId: author._id,
  });
  return { post, author, reader };
}

describe("getPostBySlug", () => {
  it("returns the full post with its author and community", async () => {
    const { post, author } = await setup();

    const result = await getPostBySlug("hooks");

    expect(result).toMatchObject({
      id: post._id.toString(),
      title: "Hooks",
      authorId: author._id.toString(),
      content: "## Hooks\n\nUse them well.",
      coverImage: "/seed/covers/hooks.jpg",
      author: { name: "Sara Khalil", username: "sara-khalil", headline: "Frontend developer", image: "/seed/avatars/sara.svg" },
      community: { name: "React", slug: "react" },
    });
  });

  it("returns null for an unknown slug", async () => {
    expect(await getPostBySlug("missing")).toBeNull();
  });
});

describe("comments", () => {
  it("adds comments and lists them oldest first with their author", async () => {
    const { post, author, reader } = await setup();

    await addComment({ postId: post._id.toString() }, reader._id.toString(), "First");
    await addComment({ postId: post._id.toString() }, author._id.toString(), "Second");
    const comments = await listComments({ postId: post._id.toString() });

    expect(comments.map((c) => [c.content, c.author.name])).toEqual([
      ["First", "Omar Saad"],
      ["Second", "Sara Khalil"],
    ]);
    expect(comments[0].authorId).toBe(reader._id.toString());
  });

  it("lets only the author delete a comment", async () => {
    const { post, author, reader } = await setup();
    const comment = await addComment({ postId: post._id.toString() }, reader._id.toString(), "Mine");
    if (typeof comment === "string") throw new Error(comment);

    expect(await deleteComment(comment.id, author._id.toString())).toBe("forbidden");
    expect(await deleteComment(comment.id, reader._id.toString())).toBe("deleted");
    expect(await deleteComment(comment.id, reader._id.toString())).toBe("not-found");
  });
});
