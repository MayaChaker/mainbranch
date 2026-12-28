import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { writeNextInsights } from "@/lib/news/write-insights";

// Asks Claude for the notes of one new story, from your machine. Same work as
// one call of the hourly GitHub Action. Each run costs about 2 cents.
async function main() {
  await connectDB();
  console.log(`Writing AI notes in ${mongoose.connection.name}...`);
  console.log(await writeNextInsights());
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
