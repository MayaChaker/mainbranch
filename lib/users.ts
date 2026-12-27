import mongoose, { Types } from "mongoose";
import { User } from "@/models/User";
import type { ProfileUpdate } from "@/schemas/users";

export type SettingsUser = {
  name: string;
  username: string | null;
  headline: string;
  bio: string;
  skills: string[];
  image: string | null;
  email: string;
  providers: string[];
};

type EditableUser = Pick<SettingsUser, "name" | "username" | "headline" | "bio" | "skills">;

export type UpdateProfileResult =
  | { status: "updated"; user: EditableUser; previousUsername: string | null }
  | { status: "username-taken" }
  | { status: "not-found" };

function isUsernameTaken(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000 &&
    "keyPattern" in error &&
    typeof error.keyPattern === "object" &&
    error.keyPattern !== null &&
    "username" in error.keyPattern
  );
}

// Only for the owner on /settings: includes the email and the linked providers.
export async function getSettingsUser(userId: string): Promise<SettingsUser | null> {
  const user = await User.findById(userId).select("name username headline bio skills image email").lean();
  if (!user) return null;

  // Auth.js stores one "accounts" document per linked provider (GitHub, Google).
  const accounts = await mongoose.connection
    .collection("accounts")
    .find({ userId: new Types.ObjectId(userId) }, { projection: { provider: 1 } })
    .toArray();

  return {
    name: user.name ?? "",
    username: user.username ?? null,
    headline: user.headline ?? "",
    bio: user.bio ?? "",
    skills: user.skills ?? [],
    image: user.image ?? null,
    email: user.email,
    providers: [...new Set(accounts.map((account) => String(account.provider)))],
  };
}

export async function updateProfile(userId: string, input: ProfileUpdate): Promise<UpdateProfileResult> {
  const before = await User.findById(userId).select("username").lean();
  if (!before) return { status: "not-found" };

  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: input },
      { new: true, runValidators: true, projection: { name: 1, username: 1, headline: 1, bio: 1, skills: 1 } },
    ).lean();
    if (!user) return { status: "not-found" };

    return {
      status: "updated",
      previousUsername: before.username ?? null,
      user: {
        name: user.name ?? "",
        username: user.username ?? null,
        headline: user.headline ?? "",
        bio: user.bio ?? "",
        skills: user.skills ?? [],
      },
    };
  } catch (error) {
    // The unique index decides, so two people saving the same username at once cannot both win.
    if (isUsernameTaken(error)) return { status: "username-taken" };
    throw error;
  }
}
