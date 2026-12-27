"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

// The profile page is cached for everyone, so the owner check runs in the browser.
// It only hides a link: /settings always edits the signed-in user, never this id.
export function EditProfileLink({ userId }: { userId: string }) {
  const { data: session } = useSession();
  if (session?.user?.id !== userId) return null;
  return (
    <Link
      href="/settings"
      className="rounded-control border border-border-strong px-3.5 py-1.5 font-medium transition-colors hover:border-accent hover:text-accent-text"
    >
      Edit profile
    </Link>
  );
}
