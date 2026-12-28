import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// "Someone commented on your post" / "Someone replied to your comment".
// Created by addComment (lib/comments.ts); deleted with the comment.
const notificationSchema = new Schema(
  {
    // Who gets it.
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Who wrote the comment.
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["post-comment", "comment-reply"], required: true },
    postId: { type: Schema.Types.ObjectId, ref: "Post" },
    storyId: { type: Schema.Types.ObjectId, ref: "Story" },
    commentId: { type: Schema.Types.ObjectId, ref: "Comment", required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });
notificationSchema.index({ commentId: 1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema>;

export const Notification: Model<NotificationDoc> =
  models.Notification ?? model<NotificationDoc>("Notification", notificationSchema);
