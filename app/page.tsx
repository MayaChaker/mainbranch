import Link from "next/link";
import { CommunityIcon } from "@/components/communities/CommunityIcon";
import { getHomeData } from "@/lib/home";
import { Hero } from "@/components/home/Hero";
import { JoinCard } from "@/components/layout/SessionCards";
import { WhatsNew } from "@/components/news/WhatsNew";
import { PostRow } from "@/components/posts/PostRow";
import { EmptyState } from "@/components/ui/EmptyState";

export const revalidate = 300;

export default async function HomePage() {
  const { communities, posts, postCounts, stories } = await getHomeData();

  return (
    <>
      <Hero communities={communities} postCounts={postCounts} />

      <WhatsNew stories={stories} />

      <div className="mx-auto grid max-w-[1240px] items-start gap-6 px-4 py-10 md:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="latest-title" className="overflow-hidden rounded-container border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 id="latest-title" className="text-[15px] font-semibold">
              Latest posts
            </h2>
            <Link href="/communities" className="text-[13px] text-text-muted hover:text-text">
              By community →
            </Link>
          </div>
          {posts.length > 0 ? (
            posts.map((post) => <PostRow key={post.id} post={post} />)
          ) : (
            <EmptyState
              title="No posts yet"
              description="Posts from every community will show here."
              action={
                <Link href="/communities" className="font-medium text-accent-text hover:underline">
                  Browse communities
                </Link>
              }
            />
          )}
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <JoinCard />
          {communities.length > 0 && (
            <section className="overflow-hidden rounded-container border border-border bg-surface">
              <h2 className="border-b border-border px-5 py-4 text-[15px] font-semibold">Communities</h2>
              <ul className="py-1.5">
                {communities.map((community) => (
                  <li key={community.id}>
                    <Link
                      href={`/communities/${community.slug}`}
                      className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-muted"
                    >
                      <CommunityIcon slug={community.slug} name={community.name} size={30} />
                      <span className="min-w-0 flex-1 truncate">{community.name}</span>
                      <span className="font-mono text-xs text-text-subtle">
                        {postCounts[community.id] ?? 0} {(postCounts[community.id] ?? 0) === 1 ? "post" : "posts"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
