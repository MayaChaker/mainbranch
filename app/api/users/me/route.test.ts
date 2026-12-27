import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { User } from "@/models/User";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => cache);

const { PATCH } = await import("./route");

let replSet: MongoMemoryReplSet;
let mayaId: string;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await User.init();
}, 180_000);

beforeEach(async () => {
  const maya = await User.create({ email: "maya@example.com", name: "Maya", username: "maya" });
  mayaId = maya._id.toString();
  session.current = { user: { id: mayaId } };
  cache.revalidatePath.mockClear();
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

function patch(body: unknown) {
  return PATCH(
    new Request("http://localhost/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("PATCH /api/users/me", () => {
  it("returns 401 when signed out", async () => {
    session.current = null;
    expect((await patch({ bio: "Hi." })).status).toBe(401);
  });

  it("returns 400 for a body that is not JSON", async () => {
    expect((await patch("not json")).status).toBe(400);
  });

  it("returns 400 with the field errors", async () => {
    const response = await patch({ username: "No Spaces" });
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toHaveProperty("username");
  });

  it("returns 409 when the username is taken", async () => {
    await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
    const response = await patch({ username: "sara" });

    expect(response.status).toBe(409);
    expect((await response.json()).fields).toHaveProperty("username");
  });

  it("updates only the session user's profile, whatever id the body sends", async () => {
    const sara = await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });
    const response = await patch({ bio: "Hello from Maya.", userId: sara._id.toString() });

    expect(response.status).toBe(200);
    expect((await response.json()).user).toMatchObject({ bio: "Hello from Maya.", username: "maya" });
    expect((await User.findById(sara._id).lean())?.bio).toBe("");
    expect((await User.findById(mayaId).lean())?.bio).toBe("Hello from Maya.");
  });

  it("refreshes only the profile page when the bio changes", async () => {
    await patch({ bio: "New bio." });
    expect(cache.revalidatePath.mock.calls).toEqual([["/profile/maya"]]);
  });

  it("refreshes every cached page when the username changes", async () => {
    await patch({ username: "maya-dev" });
    expect(cache.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
});
