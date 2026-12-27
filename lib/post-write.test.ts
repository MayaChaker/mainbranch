import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Bookmark } from "@/models/Bookmark";
import { Comment } from "@/models/Comment";
import { Community } from "@/models/Community";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { createPost, deletePost, updatePost } from "./post-write";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Bookmark.init(), Comment.init(), Community.init(), Membership.init(), Post.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Bookmark.deleteMany({}), Comment.deleteMany({}), Community.deleteMany({}), Membership.deleteMany({}), Post.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const author = new mongoose.Types.ObjectId().toString();
const stranger = new mongoose.Types.ObjectId().toString();

async function community(member = true) {
  const doc = await Community.create({ name: "React", slug: "react", description: "R." });
  if (member) await Membership.create({ userId: author, communityId: doc._id });
  return doc._id.toString();
}

const input = (communityId: string, title = "Caching in Next.js") => ({
  title,
  excerpt: "What the cache keeps.",
  content: "## Cache\n\nThe cache keeps pages.",
  communityId,
  topics: ["nextjs" as const],
});

describe("createPost", () => {
  it("creates the post with a slug made from the title", async () => {
    const communityId = await community();

    const result = await createPost(author, input(communityId));

    expect(result.status).toBe("created");
    if (result.status !== "created") return;
    expect(result.post.slug).toBe("caching-in-next-js");
    expect(result.communitySlug).toBe("react");
    expect((await Post.findById(result.post.id))?.authorId.toString()).toBe(author);
  });

  it("adds a suffix when the slug is taken", async () => {
    const communityId = await community();
    await createPost(author, input(communityId));

    const second = await createPost(author, input(communityId));

    expect(second.status === "created" && second.post.slug).toMatch(/^caching-in-next-js-[a-z0-9]{4}$/);
  });

  it("refuses a user who is not a member of the community", async () => {
    const communityId = await community(false);
    expect((await createPost(author, input(communityId))).status).toBe("not-member");
    expect(await Post.countDocuments()).toBe(0);
  });

  it("refuses a community that does not exist", async () => {
    expect((await createPost(author, input(new mongoose.Types.ObjectId().toString()))).status).toBe("no-community");
  });
});

describe("updatePost and deletePost", () => {
  async function existing() {
    const communityId = await community();
    const result = await createPost(author, input(communityId));
    if (result.status !== "created") throw new Error("setup failed");
    return result.post.id;
  }

  it("lets only the author update, and keeps the slug", async () => {
    const id = await existing();

    expect((await updatePost(id, stranger, { title: "Hacked title" })).status).toBe("forbidden");
    const updated = await updatePost(id, author, { title: "A better title" });

    expect(updated.status).toBe("updated");
    const saved = await Post.findById(id);
    expect(saved?.title).toBe("A better title");
    expect(saved?.slug).toBe("caching-in-next-js");
  });

  it("deletes the post with its comments and bookmarks, only for the author", async () => {
    const id = await existing();
    await Comment.create({ postId: id, authorId: stranger, content: "Nice" });
    await Bookmark.create({ postId: id, userId: stranger });

    expect((await deletePost(id, stranger)).status).toBe("forbidden");
    expect((await deletePost(id, author)).status).toBe("deleted");

    expect(await Post.countDocuments()).toBe(0);
    expect(await Comment.countDocuments()).toBe(0);
    expect(await Bookmark.countDocuments()).toBe(0);
  });

  it("reports a missing post", async () => {
    const missing = new mongoose.Types.ObjectId().toString();
    expect((await updatePost(missing, author, { title: "Anything here" })).status).toBe("not-found");
    expect((await deletePost(missing, author)).status).toBe("not-found");
  });
});
