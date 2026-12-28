"use client";

import { useEffect } from "react";
import { NOTIFICATIONS_READ_EVENT } from "./NotificationBell";

// Marks the notifications read once the page is really on screen, then tells
// the bell. Done here and not in the page render: a prefetched link to
// /notifications must not mark anything read.
export function MarkNotificationsRead({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread === 0) return;
    fetch("/api/notifications/read", { method: "POST" })
      .then((response) => {
        if (response.ok) window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
      })
      .catch(() => {});
  }, [unread]);
  return null;
}
