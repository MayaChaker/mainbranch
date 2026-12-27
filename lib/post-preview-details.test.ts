import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { Community } from "@/models/Community";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { listLatestPosts } from "./posts";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), Community.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([
    Comment.deleteMany({}),
    Community.deleteMany({}),
    Post.deleteMany({}),
    User.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function createPost(words: number) {
  const community = await Community.create({ name: "React", slug: "react", description: "React." });
  const author = await User.create({ email: "a@example.com", name: "Sara", image: "/seed/avatars/sara.svg" });
  return Post.create({
    title: "Hooks",
    slug: "hooks",
    excerpt: "Excerpt.",
    content: Array.from({ length: words }, () => "word").join(" "),
    topics: ["react", "nextjs"],
    coverImage: "/seed/covers/hooks.jpg",
    communityId: community._id,
    authorId: author._id,
  });
}

describe("listLatestPosts details", () => {
  it("returns the topics, reading time and comment count", async () => {
    const post = await createPost(450);
    for (const body of ["Nice", "Thanks"]) {
      await Comment.create({ postId: post._id, authorId: post.authorId, content: body });
    }

    const [preview] = await listLatestPosts(1);

    expect(preview).toMatchObject({
      topics: ["react", "nextjs"],
      readMinutes: 3,
      commentCount: 2,
      coverImage: "/seed/covers/hooks.jpg",
      authorImage: "/seed/avatars/sara.svg",
    });
  });

  it("never shows less than one minute or a missing comment count", async () => {
    await createPost(5);

    const [preview] = await listLatestPosts(1);

    expect(preview).toMatchObject({ readMinutes: 1, commentCount: 0 });
  });
});
