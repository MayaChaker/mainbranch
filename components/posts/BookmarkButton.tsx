"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

type State = "unknown" | "saved" | "not-saved";

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-wait disabled:opacity-70";

function Icon({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
    </svg>
  );
}

// The post page is cached for everyone, so the saved state is loaded here, per user.
export function BookmarkButton({ postId, slug }: { postId: string; slug: string }) {
  const { status } = useSession();
  const [state, setState] = useState<State>("unknown");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/posts/${postId}/bookmark`;

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch(url, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((data: { isBookmarked: boolean }) => {
        if (!cancelled) setState(data.isBookmarked ? "saved" : "not-saved");
      })
      .catch(() => {
        if (!cancelled) setState("not-saved");
      });
    return () => {
      cancelled = true;
    };
  }, [status, url]);

  if (status === "unauthenticated") {
    return (
      <Link
        href={`/signin?callbackUrl=${encodeURIComponent(`/blogs/${slug}`)}`}
        className={`${buttonClass} border-border-strong text-text-muted hover:border-accent hover:text-accent-text`}
      >
        <Icon filled={false} />
        Sign in to save
      </Link>
    );
  }

  if (status === "loading" || state === "unknown") {
    return <span aria-hidden="true" className="inline-block h-[34px] w-[84px] animate-pulse rounded-control bg-surface-muted" />;
  }

  const saved = state === "saved";

  async function toggle() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(url, { method: saved ? "DELETE" : "POST" });
      if (!response.ok) throw new Error(String(response.status));
      setState(saved ? "not-saved" : "saved");
    } catch {
      setError(saved ? "Could not remove it. Try again." : "Could not save it. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={saved}
        className={`${buttonClass} ${
          saved
            ? "border-accent bg-accent-soft text-accent-text hover:bg-transparent"
            : "border-border-strong text-text-muted hover:border-accent hover:text-accent-text"
        }`}
      >
        <Icon filled={saved} />
        {saved ? "Saved" : "Save"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-error-text">
          {error}
        </span>
      )}
    </span>
  );
}
