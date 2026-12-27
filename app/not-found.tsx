import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found — MainBranch" };

// Any URL that matches no page. Posts, communities and profiles have their own messages.
export default function NotFound() {
  return (
    <div className="mx-auto my-16 flex max-w-xl flex-col items-center gap-3 rounded-container border border-border bg-surface px-6 py-12 text-center">
      <p className="font-mono text-[13px] text-text-subtle">404</p>
      <h1 className="text-xl font-semibold">This page does not exist</h1>
      <p className="max-w-sm text-text-muted">The link may be wrong, or the page was moved.</p>
      <div className="mt-3 flex items-center gap-4">
        <Link href="/" className="font-medium text-accent-text hover:underline">
          Go home
        </Link>
        <Link href="/blogs" className="font-medium text-accent-text hover:underline">
          Browse posts
        </Link>
      </div>
    </div>
  );
}
