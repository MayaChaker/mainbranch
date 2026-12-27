import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { Community } from "@/models/Community";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { POST } = await import("./route");
const { PATCH, DELETE } = await import("./[id]/route");

let replSet: MongoMemoryReplSet;
let communityId: string;
const userId = new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([Community.init(), Membership.init(), Post.init()]);
}, 180_000);

beforeEach(async () => {
  session.current = { user: { id: userId } };
  const community = await Community.create({ name: "React", slug: "react", description: "R." });
  communityId = community._id.toString();
  await Membership.create({ userId, communityId });
});

afterEach(async () => {
  await Promise.all([Community.deleteMany({}), Membership.deleteMany({}), Post.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

const body = () => ({
  title: "Caching in Next.js",
  excerpt: "What the cache keeps.",
  content: "## Cache\n\nThe cache keeps pages for a while.",
  communityId,
  topics: ["nextjs"],
});

const json = (method: string, data: unknown) =>
  new Request("http://localhost/api", { method, body: JSON.stringify(data) });

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function created() {
  const response = await POST(json("POST", body()));
  return (await response.json()).post.id as string;
}

describe("POST /api/posts", () => {
  it("returns 401 when signed out", async () => {
    session.current = null;
    expect((await POST(json("POST", body()))).status).toBe(401);
  });

  it("returns 400 with field errors for a bad post", async () => {
    const response = await POST(json("POST", { ...body(), title: "Hi" }));
    expect(response.status).toBe(400);
    expect((await response.json()).fields.title).toBeDefined();
  });

  it("returns 403 when the user is not a member", async () => {
    await Membership.deleteMany({});
    expect((await POST(json("POST", body()))).status).toBe(403);
  });

  it("creates the post with 201, as the signed-in user", async () => {
    const response = await POST(json("POST", { ...body(), authorId: "someone-else" }));
    expect(response.status).toBe(201);
    const { post } = await response.json();
    expect(post.slug).toBe("caching-in-next-js");
    expect((await Post.findById(post.id))?.authorId.toString()).toBe(userId);
  });
});

describe("PATCH and DELETE /api/posts/[id]", () => {
  it("returns 401 when signed out", async () => {
    const id = await created();
    session.current = null;
    expect((await PATCH(json("PATCH", { title: "New title here" }), ctx(id))).status).toBe(401);
    expect((await DELETE(json("DELETE", {}), ctx(id))).status).toBe(401);
  });

  it("returns 404 for a post that does not exist", async () => {
    expect((await PATCH(json("PATCH", { title: "New title here" }), ctx("not-an-id"))).status).toBe(404);
    expect((await DELETE(json("DELETE", {}), ctx(new mongoose.Types.ObjectId().toString()))).status).toBe(404);
  });

  it("returns 403 for someone else's post", async () => {
    const id = await created();
    session.current = { user: { id: new mongoose.Types.ObjectId().toString() } };
    expect((await PATCH(json("PATCH", { title: "New title here" }), ctx(id))).status).toBe(403);
    expect((await DELETE(json("DELETE", {}), ctx(id))).status).toBe(403);
    expect(await Post.countDocuments()).toBe(1);
  });

  it("returns 400 for a bad change", async () => {
    const id = await created();
    expect((await PATCH(json("PATCH", { title: "Hi" }), ctx(id))).status).toBe(400);
  });

  it("updates with 200 and deletes with 204", async () => {
    const id = await created();
    const updated = await PATCH(json("PATCH", { title: "A better title" }), ctx(id));
    expect(updated.status).toBe(200);
    expect((await updated.json()).post.title).toBe("A better title");

    expect((await DELETE(json("DELETE", {}), ctx(id))).status).toBe(204);
    expect(await Post.countDocuments()).toBe(0);
  });
});
