import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { seedCommunities } from "@/lib/seed-communities";
import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { COMMUNITIES, DEMO_AUTHORS, POSTS } from "./seed-data";

const UPSERT = {
  upsert: true,
  returnDocument: "after",
  runValidators: true,
} as const;

async function seed() {
  await connectDB();
  const dbName = mongoose.connection.name;
  if (dbName === "mainbranch") {
    throw new Error("Refusing to seed the production database.");
  }
  console.log(`Seeding ${dbName}...`);
  const authorIds = new Map<string, mongoose.Types.ObjectId>();
  for (const author of DEMO_AUTHORS) {
    const user = await User.findOneAndUpdate({ email: author.email }, { $set: author }, UPSERT);
    if (!user) throw new Error(`Demo user ${author.email} was not saved.`);
    authorIds.set(author.email, user._id);
  }
  const communityIds = await seedCommunities(COMMUNITIES);
  for (const { communitySlug, authorEmail, ...post } of POSTS) {
    const communityId = communityIds.get(communitySlug);
    const authorId = authorIds.get(authorEmail);
    if (!communityId) throw new Error(`Unknown community: ${communitySlug}`);
    if (!authorId) throw new Error(`Unknown author: ${authorEmail}`);
    await Membership.updateOne(
      { userId: authorId, communityId },
      { $setOnInsert: { userId: authorId, communityId } },
      { upsert: true },
    );
    await Post.updateOne(
      { slug: post.slug },
      { $set: { ...post, authorId, communityId } },
      { upsert: true, runValidators: true },
    );
  }
  console.log(
    `Done: ${DEMO_AUTHORS.length} users, ${COMMUNITIES.length} communities, ${POSTS.length} posts.`,
  );
}
seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
