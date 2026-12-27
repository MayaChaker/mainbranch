import { z } from "zod";
import { TOPICS } from "@/constants/topics";

export const LIMITS = {
  title: { min: 5, max: 120 },
  excerpt: { min: 10, max: 200 },
  content: { min: 20, max: 20000 },
  topics: 5,
} as const;

const coverImage = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .max(500)
    .url()
    .refine((url) => url.startsWith("https://"), "Use an https:// image link.")
    .optional(),
);

const fields = {
  title: z.string().trim().min(LIMITS.title.min, "Give the post a title of at least 5 characters.").max(LIMITS.title.max),
  excerpt: z.string().trim().min(LIMITS.excerpt.min, "Write a summary of at least 10 characters.").max(LIMITS.excerpt.max),
  content: z.string().trim().min(LIMITS.content.min, "The post needs at least 20 characters.").max(LIMITS.content.max),
  topics: z
    .array(z.enum(TOPICS))
    .max(LIMITS.topics, "Pick up to five topics.")
    .transform((topics) => [...new Set(topics)]),
  coverImage,
};

// Shared by the post form and the API. The author always comes from the session.
export const postInputSchema = z.object({
  ...fields,
  topics: fields.topics.default([]),
  communityId: z.string().regex(/^[a-f0-9]{24}$/i, "Choose a community."),
});

// Editing never moves a post to another community or changes its author.
export const postUpdateSchema = z
  .object({
    title: fields.title.optional(),
    excerpt: fields.excerpt.optional(),
    content: fields.content.optional(),
    topics: fields.topics.optional(),
    coverImage: fields.coverImage,
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), "Nothing to change.");

export type PostInput = z.infer<typeof postInputSchema>;
export type PostUpdate = z.infer<typeof postUpdateSchema>;
