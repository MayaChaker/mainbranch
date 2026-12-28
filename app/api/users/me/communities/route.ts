import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { errorResponse } from "@/lib/api";
import { listUserCommunities } from "@/lib/communities";
import { connectDB } from "@/lib/db";

// The communities the signed-in user joined, as slugs. The home page stays
// cached for everyone; the browser asks for this to show "Your stack".
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse(401, "Sign in first.");

  await connectDB();
  const communities = await listUserCommunities(userId);
  return NextResponse.json(
    { slugs: communities.map((community) => community.slug) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
