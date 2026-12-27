"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Avatar } from "@/components/ui/Avatar";

// Signed in: a "write" bar above the feed. Signed out: nothing here.
export function ComposeBar() {
  const { data: session } = useSession();
  const name = session?.user?.name;
  if (!name) return null;

  return (
    <Link
      href="/create"
      className="flex items-center gap-3 rounded-container border border-border bg-surface p-3 pl-4 transition-colors hover:border-border-strong"
    >
      <Avatar name={name} size={32} />
      <span className="flex-1 text-text-subtle">Share something you learned…</span>
      <span className="rounded-control bg-accent px-3.5 py-2 font-medium text-on-accent">Write a post</span>
    </Link>
  );
}

// Signed out: an invitation to join. Signed in: nothing here.
export function JoinCard() {
  const { status } = useSession();
  if (status !== "unauthenticated") return null;

  return (
    <section className="flex flex-col gap-3 rounded-container border border-border bg-surface p-5">
      <h2 className="text-[15px] font-semibold">New here?</h2>
      <p className="leading-relaxed text-text-muted">
        Sign in to join communities, write posts and keep a reading list. It takes one click with GitHub or Google.
      </p>
      <Link
        href="/signin"
        className="mt-1 rounded-control bg-accent px-4 py-2.5 text-center font-medium text-on-accent transition-colors hover:bg-accent-hover"
      >
        Sign in
      </Link>
    </section>
  );
}
