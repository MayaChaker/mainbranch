"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import Link from "next/link";

// Shown when a page throws, for example when the database cannot be reached.
// In production Next.js hides the real message from the browser; the digest
// matches the server log, so a user can report it without seeing internals.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto my-16 flex max-w-xl flex-col items-center gap-3 rounded-container border border-border bg-surface px-6 py-12 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="max-w-sm text-text-muted">
        This page could not load. It is usually a short network problem, so trying again often works.
      </p>
      {digest && <p className="font-mono text-xs text-text-subtle">Error code: {digest}</p>}
      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link href="/" className="font-medium text-accent-text hover:underline">
          Go home
        </Link>
      </div>
    </div>
  );
}
