"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RemoveBookmarkButton({ postId, title }: { postId: string; title: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function remove() {
    setPending(true);
    setError(false);
    const response = await fetch(`/api/posts/${postId}/bookmark`, { method: "DELETE" });
    if (response.ok) {
      // The list is rendered on the server: ask it again without this post.
      router.refresh();
      return;
    }
    setPending(false);
    setError(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label={`Remove bookmark: ${title}`}
        className="font-medium text-text-muted hover:text-error-text disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {error && (
        <span role="alert" className="text-error-text">
          Could not remove it. Try again.
        </span>
      )}
    </>
  );
}
