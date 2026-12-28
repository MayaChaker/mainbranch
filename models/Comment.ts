import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

// A comment on a post or on a news story, never both. A reply points to the
// comment it answers with parentId; replies are one level deep.
const commentSchema = new Schema(
  {
    content: { type: String, required: true, trim: true },
    postId: { type: Schema.Types.ObjectId, ref: "Post" },
    storyId: { type: Schema.Types.ObjectId, ref: "Story" },
    parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

commentSchema.pre("validate", function () {
  if (Boolean(this.postId) === Boolean(this.storyId)) {
    this.invalidate("postId", "A comment belongs to a post or a story.");
  }
});

commentSchema.index({ postId: 1, createdAt: 1 });
commentSchema.index({ storyId: 1, createdAt: 1 });
commentSchema.index({ parentId: 1 });

export type CommentDoc = InferSchemaType<typeof commentSchema>;

export const Comment: Model<CommentDoc> =
  models.Comment ?? model<CommentDoc>("Comment", commentSchema);
