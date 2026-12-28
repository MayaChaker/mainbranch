import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CommunityRow } from "@/components/communities/CommunityRow";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { StoryImage } from "@/components/news/StoryImage";
import { STORY_DATE_YEAR } from "@/components/news/story-meta";
import { PostRow } from "@/components/posts/PostRow";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { listPopularCommunities } from "@/lib/communities";
import { connectDB } from "@/lib/db";
import { searchAll, SEARCH_LIMIT } from "@/lib/search";
import { MAX_SEARCH_LENGTH } from "@/schemas/communities";

export const metadata: Metadata = {
  title: "Search — MainBranch",
};

const querySchema = z.object({
  q: z
    .string()
    .trim()
    .max(MAX_SEARCH_LENGTH)
    .optional()
    .transform((value) => value || undefined),
});

const seeAll = "text-[13px] font-medium text-accent-text hover:underline";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const parsed = querySchema.safeParse({ q: Array.isArray(params.q) ? params.q[0] : params.q });
  if (!parsed.success) redirect("/search");
  const q = parsed.data.q;

  await connectDB();
  const [results, communities] = await Promise.all([q ? searchAll(q) : null, listPopularCommunities(8)]);
  const count = results
    ? results.posts.total + results.stories.length + results.communities.length + results.people.length
    : 0;
  const encoded = encodeURIComponent(q ?? "");

  return (
    <PageShell communities={communities}>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Search</h1>
        <p className="text-text-muted">Posts, news, communities and developers, in one place.</p>
      </div>

      <form action="/search" role="search" className="flex gap-2">
        <label htmlFor="search-page-input" className="sr-only">
          Search MainBranch
        </label>
        <input
          id="search-page-input"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={MAX_SEARCH_LENGTH}
          placeholder="Try react, hooks or a name"
          className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-control bg-accent px-4 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      {!q || !results ? (
        <EmptyState title="Search MainBranch" description="Type a word to find posts, news, communities and developers." />
      ) : count === 0 ? (
        <EmptyState
          title={`No results for “${q}”`}
          description="Try a shorter or different word."
          action={
            <Link href="/communities" className="font-medium text-accent-text hover:underline">
              Browse communities
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-[13px] text-text-subtle" role="status">
            Results for “{q}”
          </p>

          {results.posts.items.length > 0 && (
            <Panel
              title={`Posts (${results.posts.total})`}
              action={
                results.posts.total > SEARCH_LIMIT ? (
                  <Link href={`/blogs?search=${encoded}`} className={seeAll}>
                    See all {results.posts.total}
                  </Link>
                ) : undefined
              }
            >
              {results.posts.items.map((post) => (
                <PostRow key={post.id} post={post} />
              ))}
            </Panel>
          )}

          {results.stories.length > 0 && (
            <Panel title={`News (${results.stories.length})`}>
              <ul className="grid gap-3 p-4 sm:grid-cols-2">
                {results.stories.map((story) => (
                  <li key={story.id}>
                    <Link
                      href={`/news/${story.id}`}
                      className="group flex h-full gap-3 rounded-control border border-border p-2.5 transition-colors hover:border-border-strong"
                    >
                      <div className="w-28 shrink-0 overflow-hidden rounded-md border border-border">
                        <StoryImage image={story.image} sourceName={story.sourceName} community={story.community} className="text-xs" />
                      </div>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="line-clamp-2 font-medium leading-snug group-hover:text-accent-text">{story.title}</span>
                        <span className="text-[12px] text-text-subtle">
                          {story.sourceName} · {STORY_DATE_YEAR.format(new Date(story.publishedAt))}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {results.communities.length > 0 && (
            <Panel
              title={`Communities (${results.communities.length})`}
              action={
                <Link href={`/communities?search=${encoded}`} className={seeAll}>
                  See all
                </Link>
              }
            >
              <ul>
                {results.communities.map((community) => (
                  <CommunityRow key={community.id} community={community} />
                ))}
              </ul>
            </Panel>
          )}

          {results.people.length > 0 && (
            <Panel title={`Developers (${results.people.length})`}>
              <ul>
                {results.people.map((person) => (
                  <li key={person.id} className="border-t border-border first:border-t-0">
                    <Link href={`/profile/${person.username}`} className="group flex items-center gap-3 px-5 py-3.5">
                      <Avatar name={person.name} src={person.image} size={40} />
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium group-hover:text-accent-text">{person.name}</span>
                        <span className="font-mono text-[12px] text-text-subtle">@{person.username}</span>
                        {person.bio && <span className="line-clamp-1 text-[13px] text-text-muted">{person.bio}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </PageShell>
  );
}
