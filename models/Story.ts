import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

// One news story from an outside feed. Stories live in our database so a
// discussion keeps its story after the story leaves the feed.
const storySchema = new Schema(
  {
    // The story's address on the source site; the same story is never saved twice.
    url: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String, default: "" },
    image: { type: String, default: null },
    sourceId: { type: String, required: true },
    sourceName: { type: String, required: true },
    topic: { type: String, required: true },
    community: { type: String, required: true },
    label: { type: String, enum: ["official", "news", "preview"], required: true },
    publishedAt: { type: Date, required: true },
  },
  { timestamps: true },
);
storySchema.index({ url: 1 }, { unique: true });
storySchema.index({ publishedAt: -1 });
storySchema.index({ topic: 1, publishedAt: -1 });

export type StoryDoc = InferSchemaType<typeof storySchema>;

export const Story: Model<StoryDoc> =
  models.Story ?? model<StoryDoc>("Story", storySchema);
