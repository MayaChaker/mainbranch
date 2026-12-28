import { spawn } from "node:child_process";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { seedCommunities } from "@/lib/seed-communities";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { Story } from "@/models/Story";
import { COMMUNITIES } from "../scripts/seed-data";
import { E2E_AUTH_SECRET, E2E_PORT, E2E_POST, E2E_SECOND_POST, E2E_SETTINGS_USERS, E2E_NOTIFY, E2E_STORY, E2E_USER } from "./support/constants";

async function main() {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri("mainbranch-e2e");

  await mongoose.connect(uri);
  const communityIds = await seedCommunities(COMMUNITIES);
  await User.create({
    _id: new mongoose.Types.ObjectId(E2E_USER.id),
    name: E2E_USER.name,
    email: E2E_USER.email,
    username: E2E_USER.username,
  });
  for (const user of Object.values(E2E_SETTINGS_USERS)) {
    await User.create({ ...user, _id: new mongoose.Types.ObjectId(user.id) });
  }
  for (const post of [E2E_POST, E2E_SECOND_POST]) {
    await Post.create({
      ...post,
      communityId: communityIds.get("react"),
      authorId: new mongoose.Types.ObjectId(E2E_USER.id),
    });
  }
  for (const { author, reader, post } of Object.values(E2E_NOTIFY)) {
    await User.create([
      { ...author, _id: new mongoose.Types.ObjectId(author.id) },
      { ...reader, _id: new mongoose.Types.ObjectId(reader.id) },
    ]);
    await Post.create({ ...post, communityId: communityIds.get("react"), authorId: new mongoose.Types.ObjectId(author.id) });
  }
  const now = new Date();
  await Story.create({
    ...E2E_STORY,
    _id: new mongoose.Types.ObjectId(E2E_STORY.id),
    publishedAt: now,
    insights: { ...E2E_STORY.insights, generatedAt: now },
    insightsTriedAt: now,
  });
  await mongoose.disconnect();

  const server = spawn("npx", ["next", "start", "-p", String(E2E_PORT)], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      MONGODB_URI: uri,
      AUTH_SECRET: E2E_AUTH_SECRET,
      AUTH_TRUST_HOST: "true",
    },
  });

  const stop = async () => {
    server.kill();
    await replSet.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  server.on("exit", async (code) => {
    await replSet.stop();
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
