import { Membership } from "@/models/Membership";
import { Post } from "@/models/Post";
import { User } from "@/models/User";

// Same rule as the User model. Anything else cannot be a username, so we skip the query.
const USERNAME = /^[a-z0-9-]{3,20}$/;

export type Profile = {
  id: string;
  name: string;
  username: string;
  headline: string;
  bio: string;
  skills: string[];
  image: string | null;
  joinedAt: Date | null;
  postCount: number;
  communityCount: number;
};

// Public data only: the email never leaves the database.
export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const normalized = username.toLowerCase();
  if (!USERNAME.test(normalized)) return null;

  const user = await User.findOne({ username: normalized })
    .select("name username headline bio skills image createdAt")
    .lean();
  if (!user) return null;

  const [postCount, communityCount] = await Promise.all([
    Post.countDocuments({ authorId: user._id }),
    Membership.countDocuments({ userId: user._id }),
  ]);

  return {
    id: user._id.toString(),
    name: user.name || normalized,
    username: normalized,
    headline: user.headline ?? "",
    bio: user.bio ?? "",
    skills: user.skills ?? [],
    image: user.image ?? null,
    joinedAt: user.createdAt ?? null,
    postCount,
    communityCount,
  };
}
