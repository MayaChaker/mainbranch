import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Post } from "@/models/Post";
import { countPostsByCommunity } from "./posts";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Post.init();
}, 180_000);

afterEach(async () => {
  await Post.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const react = new mongoose.Types.ObjectId();
const python = new mongoose.Types.ObjectId();
const author = new mongoose.Types.ObjectId();

async function post(slug: string, communityId: mongoose.Types.ObjectId) {
  await Post.create({ title: slug, slug, excerpt: "E.", content: "C", communityId, authorId: author });
}

describe("countPostsByCommunity", () => {
  it("counts the posts of each community by its id", async () => {
    await post("a", react);
    await post("b", react);
    await post("c", python);

    const counts = await countPostsByCommunity();

    expect(counts).toEqual({ [react.toString()]: 2, [python.toString()]: 1 });
  });

  it("is empty when there are no posts", async () => {
    expect(await countPostsByCommunity()).toEqual({});
  });
});
