import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { Community } from "@/models/Community";
import { Notification } from "@/models/Notification";
import { Post } from "@/models/Post";
import { Story } from "@/models/Story";
import { User } from "@/models/User";
import { addComment, deleteComment } from "./comments";
import { countUnread, listNotifications, markAllRead } from "./notifications";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), Notification.init(), Post.init(), Story.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Comment, Community, Notification, Post, Story, User].map((m) => (m as typeof Post).deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function seed() {
  const [maya, sara, omar] = await User.create([
    { email: "maya@example.com", name: "Maya", username: "maya" },
    { email: "sara@example.com", name: "Sara", username: "sara" },
    { email: "omar@example.com", name: "Omar", username: "omar" },
  ]);
  const community = await Community.create({ name: "React", slug: "react", description: "R." });
  const post = await Post.create({
    title: "Hooks in depth",
    slug: "hooks-in-depth",
    excerpt: "useEffect and friends.",
    content: "Body text for the post.",
    topics: ["react"],
    communityId: community._id,
    authorId: maya._id,
  });
  const story = await Story.create({
    url: "https://react.dev/blog/react-20",
    title: "React 20 is out",
    sourceId: "react-blog",
    sourceName: "React",
    topic: "react",
    community: "react",
    label: "official",
    publishedAt: new Date(),
  });
  return { maya: maya.id as string, sara: sara.id as string, omar: omar.id as string, postId: post.id as string, storyId: story.id as string };
}

describe("notifications", () => {
  it("tells a post's author about a new comment, linking to the comments", async () => {
    const { maya, sara, postId } = await seed();

    await addComment({ postId }, sara, "Great post!");

    expect(await countUnread(maya)).toBe(1);
    expect(await listNotifications(maya)).toEqual([
      expect.objectContaining({
        type: "post-comment",
        read: false,
        actor: { name: "Sara", username: "sara", image: null },
        title: "Hooks in depth",
        href: "/blogs/hooks-in-depth#comments",
      }),
    ]);
  });

  it("does not notify people about their own comments", async () => {
    const { maya, postId } = await seed();

    await addComment({ postId }, maya, "Thanks for reading.");

    expect(await countUnread(maya)).toBe(0);
  });

  it("tells a comment's author about a reply, and nobody about a new story comment", async () => {
    const { maya, sara, omar, storyId } = await seed();

    const first = await addComment({ storyId }, sara, "Big release.");
    if (typeof first === "string") throw new Error(first);
    expect(await countUnread(maya)).toBe(0);

    await addComment({ storyId }, omar, "Agreed!", first.id);
    await addComment({ storyId }, sara, "Replying to myself.", first.id);

    expect(await listNotifications(sara)).toEqual([
      expect.objectContaining({
        type: "comment-reply",
        actor: { name: "Omar", username: "omar", image: null },
        title: "React 20 is out",
        href: `/news/${storyId}#discussion`,
      }),
    ]);
    expect(await countUnread(omar)).toBe(0);
  });

  it("marks everything read for one user only", async () => {
    const { maya, sara, omar, postId, storyId } = await seed();
    await addComment({ postId }, sara, "One.");
    const first = await addComment({ storyId }, omar, "Two.");
    if (typeof first === "string") throw new Error(first);
    await addComment({ storyId }, maya, "Three.", first.id);

    await markAllRead(maya);

    expect(await countUnread(maya)).toBe(0);
    expect((await listNotifications(maya))[0].read).toBe(true);
    expect(await countUnread(omar)).toBe(1);
  });

  it("removes the notifications of a deleted comment and of its replies", async () => {
    const { maya, sara, omar, postId, storyId } = await seed();
    const onPost = await addComment({ postId }, sara, "Hello.");
    const top = await addComment({ storyId }, omar, "Top.");
    if (typeof onPost === "string" || typeof top === "string") throw new Error("comment failed");
    await addComment({ storyId }, sara, "Reply.", top.id);

    await deleteComment(onPost.id, sara);
    await deleteComment(top.id, omar);

    expect(await listNotifications(maya)).toEqual([]);
    expect(await listNotifications(omar)).toEqual([]);
  });
});
