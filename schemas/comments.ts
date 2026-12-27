import { z } from "zod";

export const MAX_COMMENT_LENGTH = 2000;

// Only the text comes from the client: the author is always the signed-in user.
export const commentInputSchema = z.object({
  content: z.string().trim().min(1, "Write something first.").max(MAX_COMMENT_LENGTH),
});

export type CommentInput = z.infer<typeof commentInputSchema>;
