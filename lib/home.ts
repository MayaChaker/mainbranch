import { connectDB } from "@/lib/db";
import { listPopularCommunities, type CommunityListItem } from "@/lib/communities";
import { listLatestStories, type StoryCard } from "@/lib/news/stories";
import { countPostsByCommunity, listLatestPosts, type PostPreview } from "@/lib/posts";

export type HomeData = {
  communities: CommunityListItem[];
  posts: PostPreview[];
  postCounts: Record<string, number>;
  stories: StoryCard[];
};

const EMPTY: HomeData = { communities: [], posts: [], postCounts: {}, stories: [] };

export async function getHomeData(): Promise<HomeData> {
  // CI builds run without a database. The page is then built without
  // live sections; on Vercel the variable exists and real errors still throw.
  if (!process.env.MONGODB_URI) return EMPTY;

  await connectDB();
  const [communities, posts, postCounts, stories] = await Promise.all([
    listPopularCommunities(8),
    listLatestPosts(10),
    countPostsByCommunity(),
    listLatestStories(9),
  ]);
  return { communities, posts, postCounts, stories };
}
