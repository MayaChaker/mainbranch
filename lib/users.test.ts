import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { User } from "@/models/User";
import { getSettingsUser, updateProfile } from "./users";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await User.init();
}, 180_000);

afterEach(async () => {
  await User.deleteMany({});
  await mongoose.connection.collection("accounts").deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet?.stop();
});

async function createMaya() {
  return User.create({ email: "maya@example.com", name: "Maya", username: "maya", image: "https://example.com/maya.png" });
}

describe("updateProfile", () => {
  it("saves the new values and returns the old username", async () => {
    const maya = await createMaya();

    const result = await updateProfile(maya._id.toString(), {
      name: "Maya Chaker",
      username: "maya-dev",
      bio: "I build MainBranch.",
      skills: ["react"],
    });

    expect(result).toMatchObject({
      status: "updated",
      previousUsername: "maya",
      user: { name: "Maya Chaker", username: "maya-dev", bio: "I build MainBranch.", skills: ["react"] },
    });
    expect(await User.findById(maya._id).lean()).toMatchObject({ username: "maya-dev", email: "maya@example.com" });
  });

  it("refuses a username another developer already has", async () => {
    const maya = await createMaya();
    await User.create({ email: "sara@example.com", name: "Sara", username: "sara" });

    expect(await updateProfile(maya._id.toString(), { username: "sara" })).toEqual({ status: "username-taken" });
    expect((await User.findById(maya._id).lean())?.username).toBe("maya");
  });

  it("lets a developer keep their own username", async () => {
    const maya = await createMaya();
    expect((await updateProfile(maya._id.toString(), { username: "maya", bio: "Same name." })).status).toBe("updated");
  });

  it("returns not-found for an account that does not exist", async () => {
    expect(await updateProfile(new mongoose.Types.ObjectId().toString(), { bio: "Hi." })).toEqual({ status: "not-found" });
  });
});

describe("getSettingsUser", () => {
  it("returns the editable fields and the linked sign-in providers", async () => {
    const maya = await createMaya();
    await mongoose.connection.collection("accounts").insertOne({ userId: maya._id, provider: "github", type: "oauth", providerAccountId: "1" });

    const user = await getSettingsUser(maya._id.toString());

    expect(user).toEqual({
      name: "Maya",
      username: "maya",
      headline: "",
      bio: "",
      skills: [],
      image: "https://example.com/maya.png",
      email: "maya@example.com",
      providers: ["github"],
    });
  });

  it("returns null for an account that does not exist", async () => {
    expect(await getSettingsUser(new mongoose.Types.ObjectId().toString())).toBeNull();
  });
});
