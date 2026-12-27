import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Bookmark } from "@/models/Bookmark";
import { Community } from "@/models/Community";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { BOOKMARKS_PAGE_SIZE, addBookmark, isBookmarked, listBookmarks, removeBookmark } from "./bookmarks";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Bookmark.init(), Community.init(), Post.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Bookmark.deleteMany({}), Community.deleteMany({}), Post.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function setup(postCount = 1) {
  const reader = await User.create({ email: "reader@example.com", name: "Reader", username: "reader" });
  const author = await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
  const react = await Community.create({ name: "React", slug: "react", description: "React community.", topics: [] });
  const posts = [];
  for (let i = 1; i <= postCount; i++) {
    posts.push(
      await Post.create({
        title: `Post ${i}`,
        slug: `post-${i}`,
        excerpt: "A short summary of the post.",
        content: "Some content that is long enough.",
        authorId: author._id,
        communityId: react._id,
        topics: [],
        createdAt: new Date(2026, 10, i),
      }),
    );
  }
  return { readerId: reader._id.toString(), posts: posts.map((post) => post._id.toString()) };
}

describe("addBookmark", () => {
  it("saves a post once, even when called twice", async () => {
    const { readerId, posts } = await setup();

    expect(await addBookmark(readerId, posts[0])).toBe("created");
    expect(await addBookmark(readerId, posts[0])).toBe("exists");
    expect(await Bookmark.countDocuments()).toBe(1);
  });

  it("refuses a post that does not exist", async () => {
    const { readerId } = await setup();
    const missing = new mongoose.Types.ObjectId().toString();

    expect(await addBookmark(readerId, missing)).toBe("not-found");
    expect(await Bookmark.countDocuments()).toBe(0);
  });
});

describe("isBookmarked and removeBookmark", () => {
  it("tracks the saved state for one user only", async () => {
    const { readerId, posts } = await setup();
    const otherId = new mongoose.Types.ObjectId().toString();
    await addBookmark(readerId, posts[0]);

    expect(await isBookmarked(readerId, posts[0])).toBe(true);
    expect(await isBookmarked(otherId, posts[0])).toBe(false);

    await removeBookmark(readerId, posts[0]);
    expect(await isBookmarked(readerId, posts[0])).toBe(false);
  });
});

describe("listBookmarks", () => {
  it("lists saved posts, most recently saved first, with the saved date", async () => {
    const { readerId, posts } = await setup(3);
    await Bookmark.create({ userId: readerId, postId: posts[2], createdAt: new Date(2026, 11, 1) });
    await Bookmark.create({ userId: readerId, postId: posts[0], createdAt: new Date(2026, 11, 3) });

    const result = await listBookmarks(readerId, 1);

    expect(result.items.map((item) => item.title)).toEqual(["Post 1", "Post 3"]);
    expect(result.items[0]).toMatchObject({ authorName: "Sara", community: { slug: "react" } });
    expect(new Date(result.items[0].savedAt)).toEqual(new Date(2026, 11, 3));
    expect(result).toMatchObject({ page: 1, totalPages: 1, total: 2 });
  });

  it("pages through many bookmarks", async () => {
    const { readerId, posts } = await setup(BOOKMARKS_PAGE_SIZE + 2);
    for (const [index, postId] of posts.entries()) {
      await Bookmark.create({ userId: readerId, postId, createdAt: new Date(2026, 11, 1, 0, index) });
    }

    const second = await listBookmarks(readerId, 2);

    expect(second.items).toHaveLength(2);
    expect(second).toMatchObject({ page: 2, totalPages: 2, total: BOOKMARKS_PAGE_SIZE + 2 });
  });

  it("returns an empty list for someone with no bookmarks", async () => {
    const result = await listBookmarks(new mongoose.Types.ObjectId().toString(), 1);
    expect(result).toEqual({ items: [], page: 1, totalPages: 1, total: 0 });
  });
});
