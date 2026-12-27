import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { listBookmarks } from "@/lib/bookmarks";
import { listPopularCommunities } from "@/lib/communities";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PostRow } from "@/components/posts/PostRow";
import { RemoveBookmarkButton } from "@/components/posts/RemoveBookmarkButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { PostDate } from "@/components/ui/PostDate";
import { postsQuerySchema } from "@/schemas/posts-query";

export const metadata: Metadata = { title: "Bookmarks — MainBranch" };

function bookmarksHref(page: number) {
  return page > 1 ? `/bookmarks?page=${page}` : "/bookmarks";
}

// Dynamic: every user sees their own list. The session decides whose list, never the URL.
export default async function BookmarksPage({ searchParams }: PageProps<"/bookmarks">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent("/bookmarks")}`);

  const parsed = postsQuerySchema.shape.page.safeParse((await searchParams).page);
  if (!parsed.success) redirect("/bookmarks");
  const page = parsed.data;

  await connectDB();
  const [bookmarks, sidebar] = await Promise.all([listBookmarks(userId, page), listPopularCommunities(8)]);
  // After removing the last post of the last page, go back to a page that exists.
  if (page > bookmarks.totalPages) redirect(bookmarksHref(bookmarks.totalPages));

  return (
    <PageShell communities={sidebar}>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Bookmarks</h1>
        <p className="text-text-muted">Posts you saved to read later.</p>
      </div>

      <Panel
        title="Saved posts"
        action={
          <span className="text-[13px] text-text-subtle">
            {bookmarks.total} {bookmarks.total === 1 ? "post" : "posts"} · recently saved first
          </span>
        }
      >
        {bookmarks.items.length > 0 ? (
          bookmarks.items.map((post) => (
            <PostRow
              key={post.id}
              post={post}
              footer={
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-text-subtle">
                  <span>
                    Saved <PostDate date={post.savedAt} />
                  </span>
                  <span aria-hidden="true">·</span>
                  <RemoveBookmarkButton postId={post.id} title={post.title} />
                </p>
              }
            />
          ))
        ) : (
          <EmptyState
            title="You haven't saved any posts yet"
            description="Explore technical content and save posts you want to revisit."
            action={
              <Link href="/blogs" className="font-medium text-accent-text hover:underline">
                Browse posts
              </Link>
            }
          />
        )}
      </Panel>

      <Pagination page={bookmarks.page} totalPages={bookmarks.totalPages} hrefForPage={bookmarksHref} />
    </PageShell>
  );
}
