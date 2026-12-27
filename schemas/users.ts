import { z } from "zod";
import { TOPICS } from "@/constants/topics";

export const PROFILE_LIMITS = {
  name: { min: 2, max: 50 },
  headline: 80,
  bio: 300,
  skills: 10,
} as const;

// Same rule as the User model and decision 008.
export const USERNAME_PATTERN = /^[a-z0-9-]{3,20}$/;

// Shared by the settings form and PATCH /api/users/me. Every field is optional,
// but a request must change at least one. Unknown fields (ids, email) are dropped.
export const profileUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(PROFILE_LIMITS.name.min, "Use at least 2 characters.")
      .max(PROFILE_LIMITS.name.max, "Use 50 characters or fewer."),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(USERNAME_PATTERN, "Use 3 to 20 lowercase letters, numbers or dashes."),
    headline: z.string().trim().max(PROFILE_LIMITS.headline, "Use 80 characters or fewer."),
    bio: z.string().trim().max(PROFILE_LIMITS.bio, "Use 300 characters or fewer."),
    skills: z
      .array(z.enum(TOPICS))
      .max(PROFILE_LIMITS.skills, "Pick up to ten skills.")
      .transform((skills) => [...new Set(skills)]),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Change at least one field.");

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
