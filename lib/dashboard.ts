import { Types } from "mongoose";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { listBookmarks, type SavedPost } from "@/lib/bookmarks";
import { listUserCommunities, type CommunityListItem } from "@/lib/communities";
import { listLatestPosts, type PostPreview } from "@/lib/posts";

export const RECENT_LIMIT = 5;
const RECENT_BOOKMARKS = 3;

export type Dashboard = {
  profile: { name: string; username: string | null; isComplete: boolean };
  counts: { communities: number; posts: number; bookmarks: number };
  recentPosts: PostPreview[];
  communities: CommunityListItem[];
  recentBookmarks: SavedPost[];
};

// Everything the signed-in user sees on /dashboard, read in parallel.
// Real counts only: no views or other numbers we do not track.
export async function getDashboard(userId: string): Promise<Dashboard | null> {
  const user = await User.findById(userId).select("name username bio").lean();
  if (!user) return null;

  const [recentPosts, postCount, communities, bookmarks] = await Promise.all([
    listLatestPosts(RECENT_LIMIT, { authorId: userId }),
    Post.countDocuments({ authorId: new Types.ObjectId(userId) }),
    listUserCommunities(userId),
    listBookmarks(userId, 1),
  ]);

  return {
    profile: {
      name: user.name || user.username || "developer",
      username: user.username ?? null,
      // Completing the profile is optional; the dashboard only reminds while the bio is empty.
      isComplete: Boolean(user.bio?.trim()),
    },
    counts: { communities: communities.length, posts: postCount, bookmarks: bookmarks.total },
    recentPosts,
    communities,
    recentBookmarks: bookmarks.items.slice(0, RECENT_BOOKMARKS),
  };
}
