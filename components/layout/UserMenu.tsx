"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Avatar } from "@/components/ui/Avatar";

type UserMenuProps = {
  name: string;
  username?: string;
};

const itemClass =
  "rounded-md px-2.5 py-2 text-left text-text-muted hover:bg-surface-muted hover:text-text";

export function UserMenu({ name, username }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={name}
        className="flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <Avatar name={name} size={34} />
      </button>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="absolute right-0 z-40 mt-2 flex w-52 flex-col gap-0.5 rounded-container border border-border bg-surface p-1.5 shadow-lg"
        >
          <p className="truncate px-2.5 pb-2 pt-1.5 font-semibold">{name}</p>
          <Link href="/dashboard" className={itemClass}>
            Dashboard
          </Link>
          {username && (
            <Link href={`/profile/${username}`} className={itemClass}>
              Profile
            </Link>
          )}
          <Link href="/bookmarks" className={itemClass}>
            Bookmarks
          </Link>
          <Link href="/settings" className={itemClass}>
            Settings
          </Link>
          <button
            type="button"
            onClick={() => signOut({ redirectTo: "/" })}
            className={`${itemClass} border-t border-border`}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
