"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Avatar } from "@/components/ui/Avatar";
import { AuthorLink } from "@/components/profile/AuthorLink";
import { PostDate } from "@/components/ui/PostDate";
import type { CommentView } from "@/lib/comments";
import { MAX_COMMENT_LENGTH } from "@/schemas/comments";

type CommentsProps = {
  postId: string;
  slug: string;
  initialComments: CommentView[];
};

export function Comments({ postId, slug, initialComments }: CommentsProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [comments, setComments] = useState(initialComments);
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user?.id;

  // The page around this list is cached; fetch the latest comments once it is on screen.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/posts/${postId}/comments`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { comments: CommentView[] } | null) => {
        if (!cancelled && data) setComments(data.comments);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      // A server crash can answer with an empty body: never show a JSON error.
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.comment) throw new Error(data.error ?? "Could not post the comment. Try again.");
      setComments((list) => [...list, data.comment]);
      setContent("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not post the comment.");
    } finally {
      setPending(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    const response = await fetch(`/api/comments/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete the comment.");
      return;
    }
    setComments((list) => list.filter((comment) => comment.id !== id));
    router.refresh();
  }

  return (
    <section id="comments" aria-labelledby="comments-title" className="flex flex-col gap-5">
      <h2 id="comments-title" className="text-lg font-semibold tracking-tight">
        Comments <span className="font-mono text-sm font-normal text-text-subtle">({comments.length})</span>
      </h2>

      {status === "authenticated" ? (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-container border border-border bg-surface p-4">
          <label htmlFor="comment" className="sr-only">
            Your comment
          </label>
          <textarea
            id="comment"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            rows={3}
            placeholder="Add a comment…"
            className="w-full resize-y rounded-control border border-border bg-bg px-3.5 py-3 leading-relaxed placeholder:text-text-subtle focus:border-accent focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-text-subtle">
              {content.length}/{MAX_COMMENT_LENGTH}
            </span>
            <button
              type="submit"
              disabled={pending || content.trim().length === 0}
              className="rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "Posting…" : "Comment"}
            </button>
          </div>
        </form>
      ) : status === "unauthenticated" ? (
        <div className="flex flex-col items-start gap-3 rounded-container border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-text-muted">Sign in to join the conversation. Reading is open to everyone.</p>
          <Link
            href={`/signin?callbackUrl=${encodeURIComponent(`/blogs/${slug}#comments`)}`}
            className="shrink-0 rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            Sign in to comment
          </Link>
        </div>
      ) : (
        <div aria-hidden="true" className="h-[132px] animate-pulse rounded-container bg-surface" />
      )}

      {error && (
        <p role="alert" className="text-sm text-error-text">
          {error}
        </p>
      )}

      {comments.length > 0 ? (
        <ul className="flex flex-col">
          {comments.map((comment) => (
            <li key={comment.id} className="flex gap-3 border-t border-border py-4">
              <Avatar name={comment.author.name} src={comment.author.image} size={32} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-text-subtle">
                  <AuthorLink name={comment.author.name} username={comment.author.username} className="font-medium text-text" />
                  <PostDate date={comment.createdAt} />
                  {comment.authorId === userId && (
                    <button
                      type="button"
                      onClick={() => remove(comment.id)}
                      className="ml-auto text-text-subtle hover:text-error-text"
                    >
                      Delete
                    </button>
                  )}
                </p>
                <p className="whitespace-pre-line leading-relaxed text-text-muted">{comment.content}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-text-subtle">No comments yet. Be the first.</p>
      )}
    </section>
  );
}
