import { z } from "zod";
import { TOPICS } from "@/constants/topics";
import { MAX_PAGE, MAX_SEARCH_LENGTH } from "@/schemas/communities";

const emptyToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

// Everything comes from the URL (/blogs?search=&topic=&community=&page=),
// so results can be shared and survive refresh and the back button.
export const postsQuerySchema = z.object({
  search: z.preprocess(emptyToUndefined, z.string().trim().max(MAX_SEARCH_LENGTH).optional()),
  topic: z.preprocess(emptyToUndefined, z.enum(TOPICS).optional()),
  community: z.preprocess(emptyToUndefined, z.string().regex(/^[a-z0-9-]{1,40}$/).optional()),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
});

export type PostsQuery = z.infer<typeof postsQuerySchema>;
