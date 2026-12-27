import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getProfileByUsername } from "@/lib/profiles";
import { listPopularCommunities, listUserCommunities } from "@/lib/communities";
import { listLatestPosts } from "@/lib/posts";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PostRow } from "@/components/posts/PostRow";
import { CommunityRow } from "@/components/communities/CommunityRow";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PostDate } from "@/components/ui/PostDate";
import { EditProfileLink } from "@/components/profile/EditProfileLink";

// Same page for every visitor: cached, and refreshed when the owner posts, joins or edits.
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

// generateMetadata and the page both need the profile: one query per request.
const loadProfile = cache(async (username: string) => {
  await connectDB();
  return getProfileByUsername(username);
});

export async function generateMetadata({
  params,
}: PageProps<"/profile/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadProfile(username);
  if (!profile) return { title: "Developer not found — MainBranch" };
  return {
    title: `${profile.name} (@${profile.username}) — MainBranch`,
    description: profile.headline || profile.bio || `${profile.name} on MainBranch.`,
  };
}

function count(value: number, one: string, many: string) {
  return `${value} ${value === 1 ? one : many}`;
}

export default async function ProfilePage({ params }: PageProps<"/profile/[username]">) {
  const { username } = await params;
  const profile = await loadProfile(username);
  if (!profile) notFound();

  const [posts, communities, sidebar] = await Promise.all([
    listLatestPosts(20, { authorId: profile.id }),
    listUserCommunities(profile.id),
    listPopularCommunities(8),
  ]);

  return (
    <PageShell communities={sidebar}>
      <header className="overflow-hidden rounded-container border border-border bg-surface">
        <div className="h-20 bg-[linear-gradient(120deg,var(--accent-soft),transparent)]" />
        <div className="flex flex-col gap-4 px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <span className="rounded-full border-4 border-surface">
              <Avatar name={profile.name} src={profile.image} size={80} />
            </span>
            <EditProfileLink userId={profile.id} />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{profile.name}</h1>
            <p className="font-mono text-[13px] text-text-subtle">@{profile.username}</p>
            {profile.headline && <p className="font-medium text-text-muted">{profile.headline}</p>}
          </div>
          {profile.bio && <p className="max-w-2xl leading-relaxed text-text-muted">{profile.bio}</p>}
          {profile.skills.length > 0 && (
            <ul aria-label="Skills" className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-control border border-border bg-surface-muted px-2.5 py-1 font-mono text-xs text-text-muted"
                >
                  #{skill}
                </li>
              ))}
            </ul>
          )}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4 text-[13px] text-text-subtle">
            <span>{count(profile.postCount, "post", "posts")}</span>
            <span aria-hidden="true">·</span>
            <span>{count(profile.communityCount, "community", "communities")}</span>
            {profile.joinedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Joined <PostDate date={profile.joinedAt.toISOString()} />
                </span>
              </>
            )}
          </p>
        </div>
      </header>

      <Panel title="Published posts">
        {posts.length > 0 ? (
          posts.map((post) => <PostRow key={post.id} post={post} />)
        ) : (
          <EmptyState title="No posts yet" description={`${profile.name} has not published anything yet.`} />
        )}
      </Panel>

      <Panel title="Communities">
        {communities.length > 0 ? (
          <ul>
            {communities.map((community) => (
              <CommunityRow key={community.id} community={community} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No communities yet" description={`${profile.name} has not joined a community yet.`} />
        )}
      </Panel>
    </PageShell>
  );
}
