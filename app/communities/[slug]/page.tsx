import type { Metadata } from "next";
import { CommunityIcon, communityColor } from "@/components/communities/CommunityIcon";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCommunityBySlug, listPopularCommunities, listRecentMembers } from "@/lib/communities";
import { listLatestPosts } from "@/lib/posts";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PostRow } from "@/components/posts/PostRow";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { JoinLeaveButton } from "@/components/communities/JoinLeaveButton";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

async function loadCommunity(slug: string) {
  await connectDB();
  return getCommunityBySlug(slug);
}

export async function generateMetadata({
  params,
}: PageProps<"/communities/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const community = await loadCommunity(slug);
  if (!community) return { title: "Community not found — MainBranch" };
  return {
    title: `${community.name} — MainBranch`,
    description: community.description,
  };
}

export default async function CommunityPage({
  params,
}: PageProps<"/communities/[slug]">) {
  const { slug } = await params;
  const community = await loadCommunity(slug);
  if (!community) notFound();

  const [members, posts, sidebar] = await Promise.all([
    listRecentMembers(community.id, 6),
    listLatestPosts(20, { communityId: community.id }),
    listPopularCommunities(8),
  ]);
  const color = communityColor(community.slug);

  const aside = (
    <>
      <Panel title="About">
        <div className="flex flex-col gap-3 px-5 py-4">
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs text-text-subtle">Posts</dt>
              <dd className="text-lg font-semibold">{posts.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-subtle">Topics</dt>
              <dd className="text-lg font-semibold">{community.topics.length}</dd>
            </div>
          </dl>
          {community.topics.length > 0 && (
            <p className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[13px] text-text-muted">
              {community.topics.map((topic) => (
                <span key={topic}>#{topic}</span>
              ))}
            </p>
          )}
        </div>
      </Panel>
      <Panel title="Recent members">
        {members.length > 0 ? (
          <ul className="py-1.5">
            {members.map((member) => (
              <li key={member.id} className="flex items-center gap-3 px-5 py-2">
                <Avatar name={member.name} src={member.image} size={30} />
                <span className="truncate">{member.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-4 text-text-muted">No members yet. Be the first to join.</p>
        )}
      </Panel>
    </>
  );

  return (
    <PageShell communities={sidebar} aside={aside}>
      <header className="overflow-hidden rounded-container border border-border bg-surface">
        <div className="h-20" style={{ background: `linear-gradient(120deg, ${color}26, ${color}0D)` }} />
        <div className="flex flex-col gap-4 px-6 pb-6">
          <div className="-mt-8 flex flex-wrap items-end justify-between gap-4">
            <span className="rounded-[14px] border-4 border-surface">
              <CommunityIcon slug={community.slug} name={community.name} size={64} />
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{community.name}</h1>
            <p className="max-w-2xl leading-relaxed text-text-muted">{community.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-4">
            <JoinLeaveButton
              communityId={community.id}
              communityName={community.name}
              slug={community.slug}
              memberCount={community.memberCount}
            />
          </div>
        </div>
      </header>

      <Panel
        title="Posts"
        action={
          <span className="text-[13px] text-text-subtle">
            {posts.length} {posts.length === 1 ? "post" : "posts"} · newest first
          </span>
        }
      >
        {posts.length > 0 ? (
          posts.map((post) => <PostRow key={post.id} post={post} />)
        ) : (
          <EmptyState
            title="No posts yet"
            description={`Nobody has written in ${community.name} yet. Join the community and be the first.`}
          />
        )}
      </Panel>
    </PageShell>
  );
}
