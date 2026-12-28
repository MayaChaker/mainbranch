import { connectDB } from "@/lib/db";
import { listPopularCommunities, type CommunityListItem } from "@/lib/communities";
import { listLatestStories, type StoryCard } from "@/lib/news/stories";
import { countPostsByCommunity } from "@/lib/posts";

export type HomeData = {
  communities: CommunityListItem[];
  postCounts: Record<string, number>;
  stories: StoryCard[];
};

const EMPTY: HomeData = { communities: [], postCounts: {}, stories: [] };

export async function getHomeData(): Promise<HomeData> {
  // CI builds run without a database. The page is then built without
  // live sections; on Vercel the variable exists and real errors still throw.
  if (!process.env.MONGODB_URI) return EMPTY;

  await connectDB();
  const [communities, postCounts, stories] = await Promise.all([
    listPopularCommunities(8),
    countPostsByCommunity(),
    listLatestStories(9),
  ]);
  return { communities, postCounts, stories };
}
