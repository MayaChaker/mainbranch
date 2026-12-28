import { z } from "zod";

export const MAX_COMMENT_LENGTH = 2000;

// Only the text comes from the client: the author is always the signed-in user.
export const commentInputSchema = z.object({
  content: z.string().trim().min(1, "Write something first.").max(MAX_COMMENT_LENGTH),
});

export type CommentInput = z.infer<typeof commentInputSchema>;

// On a story, a comment can answer another comment.
export const storyCommentInputSchema = commentInputSchema.extend({
  parentId: z.string().regex(/^[a-f0-9]{24}$/i, "Reply to a valid comment.").optional(),
});

export type StoryCommentInput = z.infer<typeof storyCommentInputSchema>;
