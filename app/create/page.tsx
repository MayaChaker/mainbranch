import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { listUserCommunities } from "@/lib/communities";
import { PostForm } from "@/components/posts/PostForm";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Write a post — MainBranch" };

export default async function CreatePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent("/create")}`);

  await connectDB();
  const communities = await listUserCommunities(userId);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-6 px-4 py-10 md:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Write a post</h1>
        <p className="text-text-muted">Share what you learned with one of your communities.</p>
      </div>
      {communities.length > 0 ? (
        <PostForm mode="create" communities={communities.map(({ id, name }) => ({ id, name }))} />
      ) : (
        <div className="rounded-container border border-border bg-surface">
          <EmptyState
            title="Join a community first"
            description="Every post lives in a community. Join the one that fits what you want to write about."
            action={
              <Link href="/communities" className="font-medium text-accent-text hover:underline">
                Browse communities
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
