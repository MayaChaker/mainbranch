import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { getDashboard } from "@/lib/dashboard";
import { listPopularCommunities } from "@/lib/communities";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PostRow } from "@/components/posts/PostRow";
import { CommunityRow } from "@/components/communities/CommunityRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { PostDate } from "@/components/ui/PostDate";

export const metadata: Metadata = { title: "Dashboard — MainBranch" };

const primaryClass =
  "inline-flex items-center justify-center rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover";
const secondaryClass =
  "rounded-control border border-border-strong px-3.5 py-1.5 font-medium transition-colors hover:border-accent hover:text-accent-text";
const panelLinkClass = "text-[13px] font-medium text-accent-text hover:underline";

// Dynamic: built from the session user's own data on every request.
export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent("/dashboard")}`);

  await connectDB();
  const [dashboard, sidebar] = await Promise.all([getDashboard(userId), listPopularCommunities(8)]);
  // A valid session for an account that was removed: start again from sign-in.
  if (!dashboard) redirect("/signin");

  const { profile, counts } = dashboard;
  const firstName = profile.name.split(/\s+/)[0];
  const stats = [
    { label: "Joined communities", value: counts.communities, href: "/communities" },
    { label: "Published posts", value: counts.posts, href: profile.username ? `/profile/${profile.username}` : "/blogs" },
    { label: "Bookmarks", value: counts.bookmarks, href: "/bookmarks" },
  ];

  return (
    <PageShell communities={sidebar}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
          <p className="text-text-muted">Your communities, posts, and saved content in one place.</p>
        </div>
        <Link href="/create" className={primaryClass}>
          Write a post
        </Link>
      </header>

      {!profile.isComplete && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-container border border-accent/40 bg-accent-soft px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-semibold">Complete your profile</h2>
            <p className="text-[13px] text-text-muted">Add a short bio and your skills so other developers know who you are.</p>
          </div>
          <Link href="/settings" className={secondaryClass}>
            Edit profile
          </Link>
        </section>
      )}

      <ul aria-label="Overview" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link
              href={stat.href}
              className="flex flex-col gap-1 rounded-container border border-border bg-surface px-5 py-4 transition-colors hover:border-border-strong"
            >
              <span className="text-[13px] text-text-subtle">{stat.label}</span>
              <span className="text-2xl font-semibold">{stat.value}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Panel
        title="Your recent posts"
        action={
          profile.username && counts.posts > dashboard.recentPosts.length ? (
            <Link href={`/profile/${profile.username}`} className={panelLinkClass}>
              View all posts
            </Link>
          ) : undefined
        }
      >
        {dashboard.recentPosts.length > 0 ? (
          dashboard.recentPosts.map((post) => (
            <PostRow
              key={post.id}
              post={post}
              footer={
                <p className="mt-1 text-[13px]">
                  <Link href={`/blogs/${post.slug}/edit`} className="font-medium text-text-muted hover:text-accent-text" aria-label={`Edit ${post.title}`}>
                    Edit
                  </Link>
                </p>
              }
            />
          ))
        ) : (
          <EmptyState
            title="You have not written a post yet"
            description="Share something you learned with one of your communities."
            action={
              <Link href="/create" className={panelLinkClass}>
                Write your first post
              </Link>
            }
          />
        )}
      </Panel>

      <Panel
        title="Joined communities"
        action={
          <Link href="/communities" className={panelLinkClass}>
            View all communities
          </Link>
        }
      >
        {dashboard.communities.length > 0 ? (
          <ul>
            {dashboard.communities.map((community) => (
              <CommunityRow key={community.id} community={community} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No communities yet" description="Join a community to post in it and follow its topics." />
        )}
      </Panel>

      <Panel
        title="Recent bookmarks"
        action={
          <Link href="/bookmarks" className={panelLinkClass}>
            View all bookmarks
          </Link>
        }
      >
        {dashboard.recentBookmarks.length > 0 ? (
          <ul>
            {dashboard.recentBookmarks.map((post) => (
              <li key={post.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-5 py-3.5 last:border-b-0">
                <Link href={`/blogs/${post.slug}`} className="min-w-0 flex-1 truncate font-medium hover:text-accent-text">
                  {post.title}
                </Link>
                <span className="font-mono text-xs text-accent-text">{post.community.slug}/</span>
                <span className="text-[13px] text-text-subtle">
                  Saved <PostDate date={post.savedAt} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No bookmarks yet" description="Save posts you want to read again. They show up here." />
        )}
      </Panel>
    </PageShell>
  );
}
