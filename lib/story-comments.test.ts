import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { User } from "@/models/User";
import { addComment, countCommentsByStory, deleteComment, listComments } from "./comments";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), User.init()]);
}, 180_000);

afterEach(async () => {
  await Promise.all([Comment.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const storyId = () => new mongoose.Types.ObjectId().toString();

async function people() {
  const karim = await User.create({ email: "karim@example.com", name: "Karim", username: "karim" });
  const sara = await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
  return { karim: karim._id.toString(), sara: sara._id.toString() };
}

async function add(...args: Parameters<typeof addComment>) {
  const result = await addComment(...args);
  if (typeof result === "string") throw new Error(`addComment returned ${result}`);
  return result;
}

describe("comments on a story", () => {
  it("saves a comment on a story and lists it with its author", async () => {
    const { karim } = await people();
    const story = storyId();

    const comment = await add({ storyId: story }, karim, "Has anyone moved to Turbopack yet?");

    expect(comment).toMatchObject({ content: "Has anyone moved to Turbopack yet?", parentId: null, author: { name: "Karim", username: "karim" } });
    expect(await listComments({ storyId: story })).toEqual([comment]);
  });

  it("keeps the comments of each story apart", async () => {
    const { karim } = await people();
    const [a, b] = [storyId(), storyId()];
    await add({ storyId: a }, karim, "On A");
    await add({ storyId: b }, karim, "On B");

    expect((await listComments({ storyId: a })).map((c) => c.content)).toEqual(["On A"]);
  });

  it("saves a reply under its comment", async () => {
    const { karim, sara } = await people();
    const story = storyId();
    const question = await add({ storyId: story }, karim, "Question");

    const reply = await add({ storyId: story }, sara, "Answer", question.id);

    expect(reply.parentId).toBe(question.id);
  });

  it("puts a reply to a reply under the same top comment, so threads stay one level deep", async () => {
    const { karim, sara } = await people();
    const story = storyId();
    const question = await add({ storyId: story }, karim, "Question");
    const answer = await add({ storyId: story }, sara, "Answer", question.id);

    const thanks = await add({ storyId: story }, karim, "Thanks!", answer.id);

    expect(thanks.parentId).toBe(question.id);
  });

  it("refuses a reply to a comment that does not exist or belongs to another story", async () => {
    const { karim } = await people();
    const other = await add({ storyId: storyId() }, karim, "Elsewhere");

    expect(await addComment({ storyId: storyId() }, karim, "Reply", other.id)).toBe("parent-not-found");
    expect(await addComment({ storyId: storyId() }, karim, "Reply", new mongoose.Types.ObjectId().toString())).toBe("parent-not-found");
  });

  it("deletes a comment's replies with it", async () => {
    const { karim, sara } = await people();
    const story = storyId();
    const question = await add({ storyId: story }, karim, "Question");
    await add({ storyId: story }, sara, "Answer", question.id);

    expect(await deleteComment(question.id, karim)).toBe("deleted");
    expect(await listComments({ storyId: story })).toEqual([]);
  });

  it("deletes only the reply when a reply is deleted", async () => {
    const { karim, sara } = await people();
    const story = storyId();
    const question = await add({ storyId: story }, karim, "Question");
    const answer = await add({ storyId: story }, sara, "Answer", question.id);

    await deleteComment(answer.id, sara);

    expect((await listComments({ storyId: story })).map((c) => c.content)).toEqual(["Question"]);
  });

  it("counts comments and replies per story", async () => {
    const { karim, sara } = await people();
    const [a, b, none] = [storyId(), storyId(), storyId()];
    const question = await add({ storyId: a }, karim, "Question");
    await add({ storyId: a }, sara, "Answer", question.id);
    await add({ storyId: b }, sara, "Hi");

    expect(await countCommentsByStory([a, b, none])).toEqual({ [a]: 2, [b]: 1 });
  });
});

describe("the Comment model", () => {
  it("refuses a comment on nothing, or on a post and a story at once", async () => {
    const authorId = new mongoose.Types.ObjectId();
    const id = new mongoose.Types.ObjectId();

    await expect(Comment.create({ content: "Lost", authorId })).rejects.toThrow(/post or a story/);
    await expect(Comment.create({ content: "Both", authorId, postId: id, storyId: id })).rejects.toThrow(/post or a story/);
  });
});
