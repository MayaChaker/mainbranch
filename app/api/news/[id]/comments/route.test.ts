import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Comment } from "@/models/Comment";
import { Story } from "@/models/Story";
import { User } from "@/models/User";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => cache);

const { GET, POST } = await import("./route");
const { DELETE } = await import("../../../comments/[id]/route");

let replSet: MongoMemoryReplSet;
let storyId: string;
let userId: string;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Comment.init(), Story.init(), User.init()]);
}, 180_000);

beforeEach(async () => {
  const user = await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
  userId = user._id.toString();
  session.current = { user: { id: userId } };
  const story = await Story.create({
    url: "https://nextjs.org/blog/turbopack",
    title: "Next.js moves to Turbopack",
    sourceId: "nextjs-blog",
    sourceName: "Next.js",
    topic: "nextjs",
    community: "nextjs",
    label: "official",
    publishedAt: new Date("2026-12-16T00:00:00Z"),
  });
  storyId = story._id.toString();
});

afterEach(async () => {
  await Promise.all([Comment.deleteMany({}), Story.deleteMany({}), User.deleteMany({})]);
  vi.clearAllMocks();
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const params = (id: string) => ({ params: Promise.resolve({ id }) });

function send(body: unknown, id = storyId) {
  return POST(
    new Request("http://localhost/api", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }),
    params(id),
  );
}

describe("POST /api/news/[id]/comments", () => {
  it("returns 401 when signed out", async () => {
    session.current = null;

    expect((await send({ content: "Hi" })).status).toBe(401);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it("returns 400 for a body that is not JSON or an empty comment", async () => {
    expect((await send("not json")).status).toBe(400);
    expect((await send({ content: "   " })).status).toBe(400);
  });

  it("returns 400 for a parentId that is not an id", async () => {
    expect((await send({ content: "Hi", parentId: "abc" })).status).toBe(400);
  });

  it("returns 404 for a story that does not exist", async () => {
    expect((await send({ content: "Hi" }, "nope")).status).toBe(404);
    expect((await send({ content: "Hi" }, new mongoose.Types.ObjectId().toString())).status).toBe(404);
  });

  it("saves the comment as the signed-in user, ignoring any author in the body", async () => {
    const response = await send({ content: "Moved our SVG loader today.", authorId: new mongoose.Types.ObjectId().toString() });

    expect(response.status).toBe(201);
    const { comment } = await response.json();
    expect(comment).toMatchObject({ content: "Moved our SVG loader today.", authorId: userId, parentId: null });
    expect(cache.revalidatePath).toHaveBeenCalledWith(`/news/${storyId}`);
    expect(cache.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("saves a reply under its comment", async () => {
    const question = await (await send({ content: "Question" })).json();

    const response = await send({ content: "Answer", parentId: question.comment.id });

    expect(response.status).toBe(201);
    expect((await response.json()).comment.parentId).toBe(question.comment.id);
  });

  it("returns 404 when the comment being answered is not on this story", async () => {
    const response = await send({ content: "Answer", parentId: new mongoose.Types.ObjectId().toString() });

    expect(response.status).toBe(404);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe("GET /api/news/[id]/comments", () => {
  it("lists the comments for anyone, never from a cache", async () => {
    await send({ content: "First" });
    session.current = null;

    const response = await GET(new Request("http://localhost/api"), params(storyId));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).comments.map((c: { content: string }) => c.content)).toEqual(["First"]);
  });

  it("returns 404 for a story that does not exist", async () => {
    expect((await GET(new Request("http://localhost/api"), params("nope"))).status).toBe(404);
  });
});

describe("DELETE /api/comments/[id] on a story comment", () => {
  it("deletes the comment and refreshes the story page", async () => {
    const { comment } = await (await send({ content: "Oops" })).json();
    cache.revalidatePath.mockClear();

    const response = await DELETE(new Request("http://localhost/api", { method: "DELETE" }), params(comment.id));

    expect(response.status).toBe(204);
    expect(await Comment.countDocuments()).toBe(0);
    expect(cache.revalidatePath).toHaveBeenCalledWith(`/news/${storyId}`);
  });
});
