"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { communityColor } from "@/components/communities/CommunityIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import type { StoryCard } from "@/lib/news/stories";
import { STORY_DATE, STORY_LABELS } from "./story-meta";
import { StoryImage } from "./StoryImage";

const TOPIC_ORDER = ["ai", "nextjs", "react", "nodejs", "python", "devops", "mobile"];
// On phones the cards stack in one column; nine of them make a very long page.
const PHONE_LIMIT = 4;
// The page loads more stories than it shows, so a filter still fills the grid.
const MAX_SHOWN = 9;
const STACK = "stack";

type WhatsNewProps = {
  stories: StoryCard[];
  // Comments and replies per story id.
  commentCounts?: Record<string, number>;
};

export function WhatsNew({ stories, commentCounts = {} }: WhatsNewProps) {
  const { status } = useSession();
  const [topic, setTopic] = useState("all");
  const [expanded, setExpanded] = useState(false);
  // Slugs of the communities the signed-in user joined; null until known.
  const [stack, setStack] = useState<string[] | null>(null);
  const picked = useRef(false);

  // The page is cached for everyone, so the user's own communities are asked
  // for in the browser. Once known, "Your stack" opens first, unless the user
  // already picked a filter.
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/users/me/communities", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { slugs: string[] } | null) => {
        if (cancelled || !data) return;
        setStack(data.slugs);
        if (!picked.current && stories.some((s) => data.slugs.includes(s.community))) setTopic(STACK);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, stories]);

  const inStack = stack ? stories.filter((s) => stack.includes(s.community)) : [];
  const topics = TOPIC_ORDER.filter((t) => stories.some((s) => s.topic === t));
  const chips = [...(inStack.length > 0 ? [STACK] : []), "all", ...topics];
  const filtered = topic === STACK ? inStack : topic === "all" ? stories : stories.filter((s) => s.topic === topic);
  const shown = filtered.slice(0, MAX_SHOWN);

  function pick(next: string) {
    picked.current = true;
    setTopic(next);
  }

  return (
    <section aria-labelledby="whats-new-title" className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="font-mono text-[13px] text-accent-text">~/whats-new</p>
          <h2 id="whats-new-title" className="text-[28px] font-bold tracking-[-0.02em]">
            What&apos;s new in your stack
          </h2>
          <p className="max-w-[620px] text-text-muted">
            Releases, announcements and AI news from official sources. Open a story to talk about it.
          </p>
        </div>
      </div>

      {stories.length === 0 ? (
        <EmptyState
          title="No news yet"
          description="New releases and AI news from official sources will show here."
          action={
            <Link href="/communities" className="font-medium text-accent-text hover:underline">
              Browse communities
            </Link>
          }
        />
      ) : (
        <>
      <div role="group" aria-label="Filter stories by topic" className="flex flex-wrap gap-2 border-b border-border pb-4">
        {chips.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={topic === t}
            onClick={() => pick(t)}
            className="min-h-9 rounded-full border border-border px-3.5 font-mono text-xs text-text-muted transition-colors hover:text-text aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent-text"
          >
            {t === STACK ? "Your stack" : t === "all" ? "All" : `#${t}`}
          </button>
        ))}
      </div>

      {status === "authenticated" && stack?.length === 0 && (
        <p className="-mt-2 text-sm text-text-muted">
          <Link href="/communities" className="font-medium text-accent-text hover:underline">
            Join communities
          </Link>{" "}
          to see the news of your stack first.
        </p>
      )}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((story, i) => (
          // Hidden with CSS on small screens only: laptops always see every card,
          // and the server and the browser render the same list.
          <li key={story.id} className={!expanded && i >= PHONE_LIMIT ? "max-sm:hidden" : undefined}>
            <StoryCardView story={story} comments={commentCounts[story.id] ?? 0} />
          </li>
        ))}
      </ul>

      {!expanded && shown.length > PHONE_LIMIT && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="min-h-11 rounded-control border border-border-strong font-medium text-text hover:bg-surface-muted sm:hidden"
        >
          Show {shown.length - PHONE_LIMIT} more stories
        </button>
      )}
        </>
      )}
    </section>
  );
}

function StoryCardView({ story, comments }: { story: StoryCard; comments: number }) {
  const color = communityColor(story.community);
  const label = STORY_LABELS[story.label];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-container border border-border bg-surface transition-colors hover:border-border-strong">
      <Link href={`/news/${story.id}`} className="flex flex-1 flex-col">
        <StoryImage image={story.image} sourceName={story.sourceName} community={story.community} className="border-b border-border" />
        <div className="flex flex-1 flex-col gap-2.5 px-4.5 pb-3.5 pt-4">
          <span className="flex items-center gap-2 text-xs text-text-muted">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="font-medium text-text">{story.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={story.publishedAt}>{STORY_DATE.format(new Date(story.publishedAt))}</time>
            <span className={`ml-auto rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${label.className}`}>
              {label.text}
            </span>
          </span>
          <h3 className="line-clamp-2 min-h-[2.7em] text-[17px] font-semibold leading-snug tracking-[-0.01em] group-hover:text-accent-text">
            {story.title}
          </h3>
          {story.summary && <p className="line-clamp-2 leading-relaxed text-text-muted">{story.summary}</p>}
        </div>
      </Link>
      <div className="flex items-center gap-2 border-t border-border py-2.5 pl-4.5 pr-3">
        <Link href={`/communities/${story.community}`} className="font-mono text-xs text-text-subtle hover:text-text">
          {story.community}/
        </Link>
        <Link
          href={`/news/${story.id}#discussion`}
          className="ml-auto inline-flex min-h-8 items-center gap-1.5 rounded-control border border-border-strong px-2.5 text-[13px] text-text hover:bg-surface-muted"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          </svg>
          {comments > 0 ? `${comments} ${comments === 1 ? "comment" : "comments"}` : "Discuss"}
          <span className="sr-only">: {story.title}</span>
        </Link>
      </div>
    </article>
  );
}
