"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ redirectTo: "/" })}
      className="rounded-control border border-border-strong px-3.5 py-1.5 font-medium transition-colors hover:border-error-bg hover:text-error-text"
    >
      Sign out
    </button>
  );
}
