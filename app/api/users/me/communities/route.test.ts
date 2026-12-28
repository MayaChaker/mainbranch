import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { seedCommunities } from "@/lib/seed-communities";
import { Membership } from "@/models/Membership";
import { COMMUNITIES } from "@/scripts/seed-data";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));

const { GET } = await import("./route");

let replSet: MongoMemoryReplSet;
let ids: Map<string, mongoose.Types.ObjectId>;
const userId = new mongoose.Types.ObjectId();

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  ids = await seedCommunities(COMMUNITIES);
}, 180_000);

beforeEach(async () => {
  await Membership.deleteMany({});
  session.current = { user: { id: userId.toString() } };
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

describe("GET /api/users/me/communities", () => {
  it("asks a signed-out visitor to sign in", async () => {
    session.current = null;

    expect((await GET()).status).toBe(401);
  });

  it("lists the slugs of the communities the user joined, never cached", async () => {
    await Membership.create([
      { userId, communityId: ids.get("react") },
      { userId, communityId: ids.get("ai") },
    ]);
    await Membership.create({ userId: new mongoose.Types.ObjectId(), communityId: ids.get("python") });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).slugs.sort()).toEqual(["ai", "react"]);
  });

  it("returns an empty list before the user joins anything", async () => {
    expect(await (await GET()).json()).toEqual({ slugs: [] });
  });
});
