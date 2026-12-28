import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { MarkNotificationsRead } from "@/components/notifications/MarkNotificationsRead";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PostDate } from "@/components/ui/PostDate";
import { listPopularCommunities } from "@/lib/communities";
import { connectDB } from "@/lib/db";
import { listNotifications, type NotificationView } from "@/lib/notifications";

export const metadata: Metadata = { title: "Notifications — MainBranch" };

const ACTION: Record<NotificationView["type"], string> = {
  "post-comment": "commented on your post",
  "comment-reply": "replied to your comment on",
};

// Dynamic: every user sees their own list. The session decides whose, never the URL.
export default async function NotificationsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent("/notifications")}`);

  await connectDB();
  const [notifications, sidebar] = await Promise.all([listNotifications(userId), listPopularCommunities(8)]);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <PageShell communities={sidebar}>
      <MarkNotificationsRead unread={unread} />
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-text-muted">Comments on your posts and replies to your comments.</p>
      </div>

      <Panel title={unread > 0 ? `${unread} new` : "All caught up"}>
        {notifications.length > 0 ? (
          <ul>
            {notifications.map((n) => (
              <li key={n.id} className="border-t border-border first:border-t-0">
                <Link
                  href={n.href}
                  className={`group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-surface-muted ${n.read ? "" : "bg-accent/5"}`}
                >
                  <Avatar name={n.actor.name} src={n.actor.image} size={36} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="leading-snug text-text-muted">
                      <span className="font-medium text-text">{n.actor.name}</span> {ACTION[n.type]}{" "}
                      <span className="font-medium text-text group-hover:text-accent-text">{n.title}</span>
                    </span>
                    <span className="text-[12px] text-text-subtle">
                      <PostDate date={n.createdAt} />
                    </span>
                  </span>
                  {!n.read && (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-accent-text">
                      <span className="sr-only">New</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No notifications yet"
            description="When someone comments on your post or replies to your comment, it shows here."
            action={
              <Link href="/" className="font-medium text-accent-text hover:underline">
                See what&apos;s new
              </Link>
            }
          />
        )}
      </Panel>
    </PageShell>
  );
}
