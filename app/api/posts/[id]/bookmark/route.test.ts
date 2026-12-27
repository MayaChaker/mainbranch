import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Bookmark } from "@/models/Bookmark";
import { Post } from "@/models/Post";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { GET, POST, DELETE } = await import("./route");

let replSet: MongoMemoryReplSet;
let postId: string;
const userId = new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Bookmark.init(), Post.init()]);
}, 180_000);

beforeEach(async () => {
  session.current = { user: { id: userId } };
  const post = await Post.create({
    title: "Saved post",
    slug: "saved-post",
    excerpt: "A short summary of the post.",
    content: "Some content that is long enough.",
    authorId: new mongoose.Types.ObjectId(),
    communityId: new mongoose.Types.ObjectId(),
    topics: [],
  });
  postId = post._id.toString();
});

afterEach(async () => {
  await Promise.all([Bookmark.deleteMany({}), Post.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;

function call(handler: Handler, id = postId) {
  return handler(new Request("http://localhost/api"), { params: Promise.resolve({ id }) });
}

describe.each([
  ["GET", GET],
  ["POST", POST],
  ["DELETE", DELETE],
])("%s /api/posts/[id]/bookmark", (_method, handler) => {
  it("returns 401 when signed out", async () => {
    session.current = null;
    expect((await call(handler)).status).toBe(401);
  });

  it("returns 404 for an id that is not valid", async () => {
    expect((await call(handler, "not-an-id")).status).toBe(404);
  });

  it("returns 404 for a post that does not exist", async () => {
    expect((await call(handler, new mongoose.Types.ObjectId().toString())).status).toBe(404);
  });
});

describe("bookmark flow", () => {
  it("saves, reports and removes a bookmark for the session user", async () => {
    expect(await (await call(GET)).json()).toEqual({ isBookmarked: false });

    expect((await call(POST)).status).toBe(201);
    expect((await call(POST)).status).toBe(200);
    expect(await (await call(GET)).json()).toEqual({ isBookmarked: true });
    expect(await Bookmark.findOne({ postId }).lean()).toMatchObject({ userId: new mongoose.Types.ObjectId(userId) });

    expect((await call(DELETE)).status).toBe(204);
    expect(await (await call(GET)).json()).toEqual({ isBookmarked: false });
  });

  it("does not show one user's bookmark to another", async () => {
    await call(POST);
    session.current = { user: { id: new mongoose.Types.ObjectId().toString() } };

    expect(await (await call(GET)).json()).toEqual({ isBookmarked: false });
  });
});
