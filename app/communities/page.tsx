import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { listCommunities, listPopularCommunities } from "@/lib/communities";
import { communitiesQuerySchema, MAX_SEARCH_LENGTH } from "@/schemas/communities";
import { CommunityRow } from "@/components/communities/CommunityRow";
import { PageShell } from "@/components/layout/PageShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";

export const metadata: Metadata = {
  title: "Communities — MainBranch",
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function communitiesHref(search: string | undefined, page: number) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/communities?${query}` : "/communities";
}

const linkClass = "font-medium text-accent-text hover:underline";

export default async function CommunitiesPage({
  searchParams,
}: PageProps<"/communities">) {
  const params = await searchParams;
  const parsed = communitiesQuerySchema.safeParse({
    search: firstValue(params.search),
    page: firstValue(params.page),
  });
  if (!parsed.success) redirect("/communities");

  const { search, page } = parsed.data;
  await connectDB();
  const [{ items, totalPages, total }, sidebar] = await Promise.all([
    listCommunities({ search, page }),
    listPopularCommunities(8),
  ]);

  return (
    <PageShell communities={sidebar}>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Communities</h1>
        <p className="text-text-muted">Small groups around one technology or topic. Join one to post and comment.</p>
      </div>

      <form action="/communities" role="search" className="flex gap-2">
        <label htmlFor="community-search" className="sr-only">
          Search communities
        </label>
        <div className="flex flex-1 items-center gap-2.5 rounded-control border border-border bg-surface px-3.5 text-text-subtle focus-within:border-accent">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="community-search"
            name="search"
            type="search"
            defaultValue={search}
            maxLength={MAX_SEARCH_LENGTH}
            placeholder="Filter by name or description"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-text placeholder:text-text-subtle focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-control bg-accent px-4 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-container border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 text-[13px] text-text-subtle">
          {search ? (
            <p>
              {total} {total === 1 ? "result" : "results"} for “{search}” ·{" "}
              <Link href="/communities" className={linkClass}>
                Clear search
              </Link>
            </p>
          ) : (
            <p className="text-[15px] font-semibold text-text">
              All communities <span className="font-normal text-text-subtle">({total})</span>
            </p>
          )}
          <p>A–Z</p>
        </div>

        {items.length > 0 ? (
          <ul>
            {items.map((community) => (
              <CommunityRow key={community.id} community={community} />
            ))}
          </ul>
        ) : total > 0 ? (
          <EmptyState
            title="This page is empty"
            description={`There are only ${totalPages} pages of communities.`}
            action={<Link href={communitiesHref(search, 1)} className={linkClass}>Go to the first page</Link>}
          />
        ) : search ? (
          <EmptyState
            title="No communities found"
            description={`Nothing matches “${search}”. Try a technology name like React or Python.`}
            action={<Link href="/communities" className={linkClass}>Show all communities</Link>}
          />
        ) : (
          <EmptyState title="No communities yet" description="Communities will appear here once they are added." />
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} hrefForPage={(target) => communitiesHref(search, target)} />
    </PageShell>
  );
}
