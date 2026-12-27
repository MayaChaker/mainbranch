import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { Post } from "@/models/Post";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { GET, POST } = await import("./route");
const { DELETE } = await import("../../../comments/[id]/route");

let replSet: MongoMemoryReplSet;
let postId: string;
const userId = new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), Post.init()]);
}, 180_000);

beforeEach(async () => {
  session.current = { user: { id: userId } };
  const post = await Post.create({
    title: "Hooks",
    slug: "hooks",
    excerpt: "E.",
    content: "C",
    communityId: new mongoose.Types.ObjectId(),
    authorId: new mongoose.Types.ObjectId(),
  });
  postId = post._id.toString();
});

afterEach(async () => {
  await Promise.all([Comment.deleteMany({}), Post.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

function post(body: unknown, id = postId) {
  return POST(new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id }),
  });
}

function remove(id: string) {
  return DELETE(new Request("http://localhost/api", { method: "DELETE" }), { params: Promise.resolve({ id }) });
}

describe("POST /api/posts/[id]/comments", () => {
  it("returns 401 when signed out", async () => {
    session.current = null;
    expect((await post({ content: "Hi" })).status).toBe(401);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it("returns 400 for an empty or missing comment", async () => {
    expect((await post({ content: "  " })).status).toBe(400);
    expect((await post({})).status).toBe(400);
  });

  it("returns 400 when the body is not JSON", async () => {
    const response = await POST(new Request("http://localhost/api", { method: "POST", body: "not json" }), {
      params: Promise.resolve({ id: postId }),
    });
    expect(response.status).toBe(400);
  });

  it("returns 404 for a post that does not exist", async () => {
    expect((await post({ content: "Hi" }, "not-an-id")).status).toBe(404);
    expect((await post({ content: "Hi" }, new mongoose.Types.ObjectId().toString())).status).toBe(404);
  });

  it("creates the comment with 201, as the signed-in user", async () => {
    const response = await post({ content: "Great post", authorId: "someone-else" });

    expect(response.status).toBe(201);
    const saved = await Comment.findOne();
    expect(saved?.content).toBe("Great post");
    expect(saved?.authorId.toString()).toBe(userId);
  });
});

describe("DELETE /api/comments/[id]", () => {
  async function commentBy(authorId: string) {
    const comment = await Comment.create({ content: "Hi", postId, authorId });
    return comment._id.toString();
  }

  it("returns 401 when signed out", async () => {
    const id = await commentBy(userId);
    session.current = null;
    expect((await remove(id)).status).toBe(401);
  });

  it("returns 404 for a comment that does not exist", async () => {
    expect((await remove("not-an-id")).status).toBe(404);
    expect((await remove(new mongoose.Types.ObjectId().toString())).status).toBe(404);
  });

  it("returns 403 for someone else's comment", async () => {
    const id = await commentBy(new mongoose.Types.ObjectId().toString());
    expect((await remove(id)).status).toBe(403);
    expect(await Comment.countDocuments()).toBe(1);
  });

  it("deletes your own comment with 204", async () => {
    const id = await commentBy(userId);
    expect((await remove(id)).status).toBe(204);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe("GET /api/posts/[id]/comments", () => {
  it("lists the comments for anyone, signed in or not", async () => {
    await post({ content: "First" });
    session.current = null;

    const response = await GET(new Request("http://localhost/api"), { params: Promise.resolve({ id: postId }) });

    expect(response.status).toBe(200);
    expect((await response.json()).comments.map((c: { content: string }) => c.content)).toEqual(["First"]);
  });

  it("returns 404 for a post that does not exist", async () => {
    const response = await GET(new Request("http://localhost/api"), { params: Promise.resolve({ id: "not-an-id" }) });
    expect(response.status).toBe(404);
  });
});
