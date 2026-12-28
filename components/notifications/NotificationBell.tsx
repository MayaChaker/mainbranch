"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

// Sent by the notifications page after it marks everything read.
export const NOTIFICATIONS_READ_EVENT = "mainbranch:notifications-read";

// The bell in the navbar. The count is asked for again on every page change:
// simple, and enough without a live connection (see decision 033).
export function NotificationBell() {
  const { status } = useSession();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  // Goes up each time the notifications are marked read. A count asked for
  // before that is old news: if it comes back late, it must not bring the
  // badge back.
  const readCount = useRef(0);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    const askedAt = readCount.current;
    fetch("/api/notifications", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { unread: number } | null) => {
        if (!cancelled && data && readCount.current === askedAt) setUnread(data.unread);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, pathname]);

  useEffect(() => {
    const clear = () => {
      readCount.current += 1;
      setUnread(0);
    };
    window.addEventListener(NOTIFICATIONS_READ_EVENT, clear);
    return () => window.removeEventListener(NOTIFICATIONS_READ_EVENT, clear);
  }, []);

  if (status !== "authenticated") return null;

  return (
    <Link
      href="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative flex h-9 w-9 items-center justify-center rounded-control border border-border text-text-muted transition-colors hover:text-text"
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-error-text px-1 text-[11px] font-semibold leading-none text-bg"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
