"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Skeleton } from "@/components/ui/Skeleton";
import { UserMenu } from "./UserMenu";

export function AuthStatus() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  if (status === "loading") {
    return <Skeleton className="h-9 w-40" />;
  }

  if (session?.user) {
    return (
      <>
        <Link
          href="/create"
          className="flex items-center gap-1.5 rounded-control bg-accent px-3.5 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Write a post
        </Link>
        <UserMenu
          name={session.user.name ?? "Account"}
          username={session.user.username}
        />
      </>
    );
  }

  // On the sign-in page itself these links would point to the same page.
  if (pathname === "/signin") return null;

  return (
    <>
      <Link href="/signin" className="px-2 py-2 font-medium text-text-muted hover:text-text">
        Sign in
      </Link>
      <Link
        href="/signin"
        className="rounded-control bg-accent px-3.5 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover"
      >
        Join MainBranch
      </Link>
    </>
  );
}
