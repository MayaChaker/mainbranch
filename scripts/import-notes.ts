import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { importNotes } from "@/lib/news/import-notes";

// Usage: npm run news:notes-import -- path/to/notes.json
// The file is a JSON array: [{ storyId, meaning, advice, pros, cons, resourceIds }].
async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Give the notes file: npm run news:notes-import -- notes.json");

  const entries = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(entries)) throw new Error("The file must hold a JSON array.");

  await connectDB();
  console.log(`Importing ${entries.length} notes into ${mongoose.connection.name}...`);
  const { saved, skipped } = await importNotes(entries);
  console.log(`Saved: ${saved.length}.`);
  for (const s of skipped) console.log(`Skipped ${s.storyId}: ${s.reason}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
