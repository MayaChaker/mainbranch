"use client";

import Link from "next/link";
import { useState } from "react";
import { communityColor } from "@/components/communities/CommunityIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import type { StoryCard } from "@/lib/news/stories";

const TOPIC_ORDER = ["ai", "nextjs", "react", "nodejs", "python", "devops", "mobile"];

const LABELS: Record<StoryCard["label"], { text: string; className: string }> = {
  official: { text: "Official", className: "border-accent text-accent-text" },
  preview: { text: "Preview", className: "border-[#5C4A22] text-[#E5C07B]" },
  news: { text: "News", className: "border-border-strong text-text-muted" },
};

// Same text on the server and in the browser, whatever their time zones.
const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function WhatsNew({ stories }: { stories: StoryCard[] }) {
  const [topic, setTopic] = useState("all");

  const topics = TOPIC_ORDER.filter((t) => stories.some((s) => s.topic === t));
  const shown = topic === "all" ? stories : stories.filter((s) => s.topic === topic);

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
        {["all", ...topics].map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={topic === t}
            onClick={() => setTopic(t)}
            className="min-h-9 rounded-full border border-border px-3.5 font-mono text-xs text-text-muted transition-colors hover:text-text aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent-text"
          >
            {t === "all" ? "All" : `#${t}`}
          </button>
        ))}
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((story) => (
          <li key={story.id}>
            <StoryCardView story={story} />
          </li>
        ))}
      </ul>
        </>
      )}
    </section>
  );
}

function StoryCardView({ story }: { story: StoryCard }) {
  const color = communityColor(story.community);
  const label = LABELS[story.label];
  // Some sites refuse to show their image on other sites; then we show the
  // same panel as for a story without an image.
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-container border border-border bg-surface transition-colors hover:border-border-strong">
      <Link href={`/news/${story.id}`} className="flex flex-1 flex-col">
        {story.image && !imageFailed ? (
          // A plain <img>: these come from many outside sites, and opening the
          // Next.js image optimizer to all of them would make it a free proxy.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={story.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="aspect-video w-full border-b border-border object-cover"
          />
        ) : (
          <div
            className="flex aspect-video w-full flex-col justify-between border-b border-border p-5"
            style={{ backgroundColor: `${color}12` }}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="font-mono text-2xl font-medium" style={{ color }}>
              {story.sourceName}
            </span>
          </div>
        )}
        <div className="flex flex-1 flex-col gap-2.5 px-4.5 pb-3.5 pt-4">
          <span className="flex items-center gap-2 text-xs text-text-muted">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="font-medium text-text">{story.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={story.publishedAt}>{DATE.format(new Date(story.publishedAt))}</time>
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
          Discuss
          <span className="sr-only">: {story.title}</span>
        </Link>
      </div>
    </article>
  );
}
