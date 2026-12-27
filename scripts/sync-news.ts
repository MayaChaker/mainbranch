import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { syncNews } from "@/lib/news/sync";

// Reads the news feeds into the database from your machine, without the
// server or the secret. Same work as the hourly GitHub Action.
async function main() {
  await connectDB();
  console.log(`Syncing news into ${mongoose.connection.name}...`);
  const { saved, failed } = await syncNews();
  console.log(`Done: ${saved} stories saved.${failed.length ? ` Failed: ${failed.join(", ")}.` : ""}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
