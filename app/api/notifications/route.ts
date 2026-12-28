import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { errorResponse } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { countUnread, listNotifications } from "@/lib/notifications";

// The signed-in user's notifications: the bell asks for this on each page.
// The user comes from the session only, so nobody can read someone else's.
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in first.");

  await connectDB();
  const [notifications, unread] = await Promise.all([listNotifications(userId), countUnread(userId)]);
  return NextResponse.json({ notifications, unread }, { headers: { "Cache-Control": "no-store" } });
}
