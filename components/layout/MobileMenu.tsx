"use client";
import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { NavLink } from "./NavLink";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const username = session?.user?.username;

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-control border border-border text-text"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="absolute inset-x-0 top-full z-40 flex flex-col gap-1 border-b border-border bg-surface p-4 shadow-lg"
        >
          <form action="/search" role="search" className="mb-2" onClick={(event) => event.stopPropagation()}>
            <label htmlFor="mobile-search" className="sr-only">Search MainBranch</label>
            <input
              id="mobile-search"
              name="q"
              type="search"
              maxLength={50}
              placeholder="Search posts, news, people"
              className="w-full rounded-control border border-border bg-surface-muted px-3 py-2.5 focus:border-accent focus:outline-none"
            />
          </form>
          <NavLink href="/">Home</NavLink>
          <NavLink href="/communities" exact={false}>Communities</NavLink>
          <NavLink href="/blogs" exact={false}>Posts</NavLink>

          {session?.user ? (
            <>
              <hr className="my-2 border-border" />
              <Link href="/create" className="rounded-control bg-accent px-4 py-2.5 text-center font-medium text-on-accent">
                Write a post
              </Link>
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/notifications">Notifications</NavLink>
              {username && <NavLink href={`/profile/${username}`}>Profile</NavLink>}
              <NavLink href="/bookmarks">Bookmarks</NavLink>
              <NavLink href="/settings">Settings</NavLink>
              <button
                type="button"
                onClick={() => signOut({ redirectTo: "/" })}
                className="rounded-md px-2.5 py-2 text-left text-text-muted hover:bg-surface-muted"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <hr className="my-2 border-border" />
              <Link href="/signin" className="rounded-md px-2.5 py-2 text-text-muted hover:bg-surface-muted">
                Sign in
              </Link>
              <Link href="/signin" className="rounded-control bg-accent px-4 py-2.5 text-center font-medium text-on-accent">
                Join MainBranch
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
