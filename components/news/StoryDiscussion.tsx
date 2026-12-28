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

type StoryDiscussionProps = { storyId: string; initialComments: CommentView[] };

export function StoryDiscussion({ storyId, initialComments }: StoryDiscussionProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [comments, setComments] = useState(initialComments);
  const [replyTo, setReplyTo] = useState<CommentView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user?.id;

  // The page around this list is cached; fetch the latest comments once it is on screen.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/news/${storyId}/comments`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { comments: CommentView[] } | null) => {
        if (!cancelled && data) setComments(data.comments);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [storyId]);

  async function send(content: string, parentId?: string): Promise<boolean> {
    setError(null);
    try {
      const response = await fetch(`/api/news/${storyId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parentId ? { content, parentId } : { content }),
      });
      // A server crash can answer with an empty body: never show a JSON error.
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.comment) throw new Error(data.error ?? "Could not post the comment. Try again.");
      setComments((list) => [...list, data.comment]);
      setReplyTo(null);
      router.refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not post the comment.");
      return false;
    }
  }

  async function remove(id: string) {
    setError(null);
    const response = await fetch(`/api/comments/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete the comment.");
      return;
    }
    // Its replies are deleted with it.
    setComments((list) => list.filter((comment) => comment.id !== id && comment.parentId !== id));
    router.refresh();
  }

  const threads = comments.filter((comment) => !comment.parentId);
  const repliesOf = (id: string) => comments.filter((comment) => comment.parentId === id);

  return (
    <section id="discussion" aria-labelledby="discussion-title" className="flex scroll-mt-24 flex-col gap-5">
      <h2 id="discussion-title" className="text-lg font-semibold tracking-tight">
        Discussion <span className="font-mono text-sm font-normal text-text-subtle">({comments.length})</span>
      </h2>

      {status === "authenticated" ? (
        <CommentForm id="story-comment" label="Your comment" placeholder="What do you think about this?" submitLabel="Comment" onSend={(text) => send(text)} />
      ) : status === "unauthenticated" ? (
        <div className="flex flex-col items-start gap-3 rounded-container border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-text-muted">Sign in to join the discussion. Reading is open to everyone.</p>
          <Link
            href={`/signin?callbackUrl=${encodeURIComponent(`/news/${storyId}#discussion`)}`}
            className="shrink-0 rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            Sign in to comment
          </Link>
        </div>
      ) : (
        <div aria-hidden="true" className="h-33 animate-pulse rounded-container bg-surface" />
      )}

      {error && (
        <p role="alert" className="text-sm text-error-text">
          {error}
        </p>
      )}

      {threads.length > 0 ? (
        <ul className="flex flex-col">
          {threads.map((comment) => (
            <li key={comment.id} className="flex flex-col gap-3 border-t border-border py-4">
              <CommentItem
                comment={comment}
                own={comment.authorId === userId}
                canReply={status === "authenticated"}
                onReply={() => setReplyTo(comment)}
                onDelete={() => remove(comment.id)}
              />
              {(repliesOf(comment.id).length > 0 || replyTo?.id === comment.id) && (
                <ul className="ml-4 flex flex-col gap-4 border-l-2 border-border pl-4 sm:ml-11">
                  {repliesOf(comment.id).map((reply) => (
                    <li key={reply.id}>
                      <CommentItem
                        comment={reply}
                        small
                        own={reply.authorId === userId}
                        canReply={status === "authenticated"}
                        onReply={() => setReplyTo(comment)}
                        onDelete={() => remove(reply.id)}
                      />
                    </li>
                  ))}
                  {replyTo?.id === comment.id && (
                    <li>
                      <CommentForm
                        id={`reply-${comment.id}`}
                        label={`Reply to ${comment.author.name}`}
                        placeholder={`Reply to ${comment.author.name}…`}
                        submitLabel="Reply"
                        autoFocus
                        onSend={(text) => send(text, comment.id)}
                        onCancel={() => setReplyTo(null)}
                      />
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-text-subtle">No comments yet. Start the discussion.</p>
      )}
    </section>
  );
}

type CommentItemProps = {
  comment: CommentView;
  own: boolean;
  canReply: boolean;
  small?: boolean;
  onReply: () => void;
  onDelete: () => void;
};

function CommentItem({ comment, own, canReply, small, onReply, onDelete }: CommentItemProps) {
  return (
    <div className="flex gap-3">
      <Avatar name={comment.author.name} src={comment.author.image} size={small ? 28 : 32} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-text-subtle">
          <AuthorLink name={comment.author.name} username={comment.author.username} className="font-medium text-text" />
          <PostDate date={comment.createdAt} />
        </p>
        <p className="whitespace-pre-line leading-relaxed text-text-muted">{comment.content}</p>
        <p className="-ml-2 flex gap-1 text-[13px]">
          {canReply && (
            <button type="button" onClick={onReply} className="min-h-8 rounded-control px-2 text-text-subtle hover:bg-surface-muted hover:text-text">
              Reply<span className="sr-only"> to {comment.author.name}</span>
            </button>
          )}
          {own && (
            <button type="button" onClick={onDelete} className="min-h-8 rounded-control px-2 text-text-subtle hover:bg-surface-muted hover:text-error-text">
              Delete<span className="sr-only"> your comment</span>
            </button>
          )}
        </p>
      </div>
    </div>
  );
}

type CommentFormProps = {
  id: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
  onSend: (text: string) => Promise<boolean>;
  onCancel?: () => void;
};

function CommentForm({ id, label, placeholder, submitLabel, autoFocus, onSend, onCancel }: CommentFormProps) {
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    if (await onSend(content)) setContent("");
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-container border border-border bg-surface p-4">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={MAX_COMMENT_LENGTH}
        rows={3}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className="w-full resize-y rounded-control border border-border bg-bg px-3.5 py-3 leading-relaxed placeholder:text-text-subtle focus:border-accent focus:outline-none"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-text-subtle">
          {content.length}/{MAX_COMMENT_LENGTH}
        </span>
        <span className="flex gap-2">
          {onCancel && (
            <button type="button" onClick={onCancel} className="rounded-control px-3 py-2 text-text-muted hover:text-text">
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={pending || content.trim().length === 0}
            className="rounded-control bg-accent px-4 py-2 font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Posting…" : submitLabel}
          </button>
        </span>
      </div>
    </form>
  );
}
