import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TOPICS } from "@/constants/topics";
import { connectDB } from "@/lib/db";
import { listPopularCommunities } from "@/lib/communities";
import { listPosts } from "@/lib/posts";
import { postsQuerySchema, type PostsQuery } from "@/schemas/posts-query";
import { MAX_SEARCH_LENGTH } from "@/schemas/communities";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PostRow } from "@/components/posts/PostRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";

export const metadata: Metadata = {
  title: "Posts — MainBranch",
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function blogsHref(query: Partial<PostsQuery>) {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.topic) params.set("topic", query.topic);
  if (query.community) params.set("community", query.community);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `/blogs?${text}` : "/blogs";
}

const field =
  "rounded-control border border-border bg-surface px-3 py-2.5 text-text focus:border-accent focus:outline-none";

export default async function BlogsPage({ searchParams }: PageProps<"/blogs">) {
  const params = await searchParams;
  const parsed = postsQuerySchema.safeParse({
    search: firstValue(params.search),
    topic: firstValue(params.topic),
    community: firstValue(params.community),
    page: firstValue(params.page),
  });
  if (!parsed.success) redirect("/blogs");

  const query = parsed.data;
  // The filter form also sends the fields left empty; keep shared URLs clean.
  if (Object.values(params).some((value) => value === "")) redirect(blogsHref(query));

  await connectDB();
  const [{ items, total, totalPages }, communities] = await Promise.all([
    listPosts(query),
    listPopularCommunities(20),
  ]);
  const communityName = communities.find((c) => c.slug === query.community)?.name ?? query.community;
  const active = [
    query.search && { label: `“${query.search}”`, href: blogsHref({ ...query, search: undefined, page: 1 }) },
    query.topic && { label: `#${query.topic}`, href: blogsHref({ ...query, topic: undefined, page: 1 }) },
    query.community && { label: `${communityName}`, href: blogsHref({ ...query, community: undefined, page: 1 }) },
  ].filter((chip): chip is { label: string; href: string } => Boolean(chip));

  return (
    <PageShell communities={communities.slice(0, 8)}>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
        <p className="text-text-muted">Everything developers wrote on MainBranch, newest first.</p>
      </div>

      <form action="/blogs" role="search" className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_180px_auto]">
        <label htmlFor="post-search" className="sr-only">
          Search posts
        </label>
        <input
          id="post-search"
          name="search"
          type="search"
          defaultValue={query.search}
          maxLength={MAX_SEARCH_LENGTH}
          placeholder="Search titles and summaries"
          className={`${field} placeholder:text-text-subtle`}
        />
        <label htmlFor="post-topic" className="sr-only">
          Topic
        </label>
        <select id="post-topic" name="topic" defaultValue={query.topic ?? ""} className={field}>
          <option value="">All topics</option>
          {TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              #{topic}
            </option>
          ))}
        </select>
        <label htmlFor="post-community" className="sr-only">
          Community
        </label>
        <select id="post-community" name="community" defaultValue={query.community ?? ""} className={field}>
          <option value="">All communities</option>
          {communities.map((community) => (
            <option key={community.id} value={community.slug}>
              {community.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-control bg-accent px-4 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-text-subtle">
            {total} {total === 1 ? "post" : "posts"} for
          </span>
          {active.map((chip) => (
            <Link
              key={chip.label}
              href={chip.href}
              aria-label={`Remove filter ${chip.label}`}
              className="flex items-center gap-1.5 rounded-full border border-border-strong px-2.5 py-1 text-text transition-colors hover:border-error-bg"
            >
              {chip.label}
              <span aria-hidden="true" className="text-text-subtle">×</span>
            </Link>
          ))}
          <Link href="/blogs" className="font-medium text-accent-text hover:underline">
            Clear all
          </Link>
        </div>
      )}

      <Panel title="Latest posts" action={<span className="text-[13px] text-text-subtle">{total} total</span>}>
        {items.length > 0 ? (
          items.map((post) => <PostRow key={post.id} post={post} />)
        ) : total > 0 ? (
          <EmptyState
            title="This page is empty"
            description={`There are only ${totalPages} pages of posts.`}
            action={<Link href={blogsHref({ ...query, page: 1 })} className="font-medium text-accent-text hover:underline">Go to the first page</Link>}
          />
        ) : active.length > 0 ? (
          <EmptyState
            title="No posts match these filters"
            description="Try another word, or remove a filter."
            action={<Link href="/blogs" className="font-medium text-accent-text hover:underline">Show all posts</Link>}
          />
        ) : (
          <EmptyState title="No posts yet" description="Posts will show here once developers start writing." />
        )}
      </Panel>

      <Pagination page={query.page} totalPages={totalPages} hrefForPage={(page) => blogsHref({ ...query, page })} />
    </PageShell>
  );
}
