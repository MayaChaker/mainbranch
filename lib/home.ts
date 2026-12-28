import { connectDB } from "@/lib/db";
import { countCommentsByStory } from "@/lib/comments";
import { listPopularCommunities, type CommunityListItem } from "@/lib/communities";
import { listLatestStories, type StoryCard } from "@/lib/news/stories";
import { countPostsByCommunity } from "@/lib/posts";

export type HomeData = {
  communities: CommunityListItem[];
  postCounts: Record<string, number>;
  stories: StoryCard[];
  storyCommentCounts: Record<string, number>;
};

const EMPTY: HomeData = { communities: [], postCounts: {}, stories: [], storyCommentCounts: {} };

export async function getHomeData(): Promise<HomeData> {
  // CI builds run without a database. The page is then built without
  // live sections; on Vercel the variable exists and real errors still throw.
  if (!process.env.MONGODB_URI) return EMPTY;

  await connectDB();
  const [communities, postCounts, stories] = await Promise.all([
    listPopularCommunities(8),
    countPostsByCommunity(),
    // More than the 9 shown, so a "Your stack" or topic filter still fills the grid.
    listLatestStories(18),
  ]);
  const storyCommentCounts = await countCommentsByStory(stories.map((story) => story.id));
  return { communities, postCounts, stories, storyCommentCounts };
}
