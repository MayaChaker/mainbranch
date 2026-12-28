import { listCommunities, type CommunityListItem } from "@/lib/communities";
import { escapeRegex } from "@/lib/escape-regex";
import { searchStories, type StoryCard } from "@/lib/news/stories";
import { listPosts, type PostPreview } from "@/lib/posts";
import { User } from "@/models/User";

// How many results each section of /search shows; "See all" links go further.
export const SEARCH_LIMIT = 5;

export type PersonResult = { id: string; name: string; username: string; image: string | null; bio: string };

export type SearchResults = {
  posts: { items: PostPreview[]; total: number };
  stories: StoryCard[];
  communities: CommunityListItem[];
  people: PersonResult[];
};

// People with a public profile (a username) whose name, username or bio
// matches: searching "react" also finds React developers.
// Only public fields are read: never the email.
async function searchPeople(search: string): Promise<PersonResult[]> {
  const pattern = new RegExp(escapeRegex(search), "i");
  const users = await User.find({ username: { $exists: true, $ne: null }, $or: [{ name: pattern }, { username: pattern }, { bio: pattern }] })
    .sort({ name: 1 })
    .limit(SEARCH_LIMIT)
    .select("name username image bio")
    .lean();
  return users.map((user) => ({
    id: user._id.toString(),
    name: user.name ?? user.username ?? "",
    username: user.username ?? "",
    image: user.image ?? null,
    bio: user.bio ?? "",
  }));
}

// One search across MainBranch. The four lookups run at the same time.
// The text is always matched as plain text (escapeRegex). Call connectDB() first.
export async function searchAll(search: string): Promise<SearchResults> {
  const [posts, stories, communities, people] = await Promise.all([
    listPosts({ search, page: 1 }),
    searchStories(search, SEARCH_LIMIT),
    listCommunities({ search, page: 1 }),
    searchPeople(search),
  ]);
  return {
    posts: { items: posts.items.slice(0, SEARCH_LIMIT), total: posts.total },
    stories,
    communities: communities.items.slice(0, SEARCH_LIMIT),
    people,
  };
}
