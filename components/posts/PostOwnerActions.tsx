"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

// Only the author sees these. The API checks ownership again on every request.
export function PostOwnerActions({ postId, slug, authorId }: { postId: string; slug: string; authorId: string }) {
  const { data: session } = useSession();
  if (session?.user?.id !== authorId) return null;
  return (
    <Link
      href={`/blogs/${slug}/edit`}
      data-post-id={postId}
      className="rounded-control border border-border-strong px-3 py-1.5 text-[13px] font-medium transition-colors hover:border-accent hover:text-accent-text"
    >
      Edit post
    </Link>
  );
}

export function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setError(null);
    const response = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete the post.");
      return;
    }
    router.push("/blogs");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-container border border-error-bg/30 bg-error-bg/5 p-5">
      <h2 className="font-semibold">Delete this post</h2>
      <p className="text-text-muted">The post, its comments and every bookmark of it are removed. This cannot be undone.</p>
      {confirming ? (
        <div className="flex gap-2">
          <button type="button" onClick={remove} className="rounded-control bg-error-bg px-4 py-2 font-medium text-white">
            Yes, delete it
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-control px-4 py-2 font-medium text-text-muted hover:text-text">
            Keep it
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="w-fit rounded-control border border-error-bg/60 px-4 py-2 font-medium text-error-text hover:bg-error-bg/10"
        >
          Delete post
        </button>
      )}
      {error && <p role="alert" className="text-[13px] text-error-text">{error}</p>}
    </div>
  );
}
