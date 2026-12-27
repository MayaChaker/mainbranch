import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { errorResponse, readJson, validationError } from "@/lib/api";
import { updateProfile } from "@/lib/users";
import { profileUpdateSchema } from "@/schemas/users";

// "me" instead of an id (decision 012): the profile to change always comes from the session.
export async function PATCH(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in first.");

  const json = await readJson(request);
  if (!json.ok) return errorResponse(400, "The request body must be JSON.");
  const parsed = profileUpdateSchema.safeParse(json.body);
  if (!parsed.success) return validationError(parsed.error);

  await connectDB();
  const result = await updateProfile(userId, parsed.data);
  if (result.status === "not-found") return errorResponse(404, "Account not found.");
  if (result.status === "username-taken") {
    return errorResponse(409, "This username is taken.", { username: ["This username is taken. Try another one."] });
  }

  const { user, previousUsername } = result;
  const nameOrUsernameChanged = parsed.data.name !== undefined || user.username !== previousUsername;
  if (nameOrUsernameChanged) {
    // The name and profile link appear on posts, comments and community pages,
    // so every cached page is rebuilt on its next visit. This change is rare.
    revalidatePath("/", "layout");
  } else if (user.username) {
    revalidatePath(`/profile/${user.username}`);
  }

  return NextResponse.json({ user });
}
