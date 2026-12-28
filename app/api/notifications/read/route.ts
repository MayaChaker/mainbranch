import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { errorResponse } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { markAllRead } from "@/lib/notifications";

// Called by the notifications page once it is on screen. A POST, not part of
// the page render: a prefetched link must not mark anything read.
export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in first.");

  await connectDB();
  await markAllRead(userId);
  return NextResponse.json({ unread: 0 });
}
