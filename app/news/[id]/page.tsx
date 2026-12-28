import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CommunityIcon, communityColor } from "@/components/communities/CommunityIcon";
import { ShareButtons } from "@/components/news/ShareButtons";
import { StoryDiscussion } from "@/components/news/StoryDiscussion";
import { StoryImage } from "@/components/news/StoryImage";
import { StoryNotes } from "@/components/news/StoryNotes";
import { STORY_DATE, STORY_DATE_LONG, STORY_LABELS } from "@/components/news/story-meta";
import { listComments } from "@/lib/comments";
import { connectDB } from "@/lib/db";
import { resourcesFor } from "@/lib/news/resources";
import { getStory, listRelatedStories } from "@/lib/news/stories";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

// generateMetadata and the page both need the story: one query per request.
const loadStory = cache(async (id: string) => {
  await connectDB();
  return getStory(id);
});

// What a link to this page shows when it is pasted in WhatsApp, X, LinkedIn…
export async function generateMetadata({ params }: PageProps<"/news/[id]">): Promise<Metadata> {
  const { id } = await params;
  const story = await loadStory(id);
  if (!story) return { title: "Story not found — MainBranch" };

  const description = story.summary || `${story.sourceName} news, with a developer discussion on MainBranch.`;
  return {
    title: `${story.title} — MainBranch`,
    description,
    openGraph: {
      type: "article",
      title: story.title,
      description,
      siteName: "MainBranch",
      publishedTime: story.publishedAt,
      images: story.image ? [{ url: story.image }] : undefined,
    },
    twitter: {
      card: story.image ? "summary_large_image" : "summary",
      title: story.title,
      description,
      images: story.image ? [story.image] : undefined,
    },
  };
}

export default async function StoryPage({ params }: PageProps<"/news/[id]">) {
  const { id } = await params;
  const story = await loadStory(id);
  if (!story) notFound();

  const [comments, related] = await Promise.all([
    listComments({ storyId: story.id }),
    listRelatedStories(story.topic, story.id, 3),
  ]);
  const label = STORY_LABELS[story.label];
  // The resources Claude picked for this story come first; the list itself
  // is always ours (lib/news/resources.ts).
  const picked = story.insights?.resourceIds ?? [];
  const rank = (id: string) => (picked.includes(id) ? picked.indexOf(id) : picked.length);
  const resources = resourcesFor(story.community).toSorted((a, b) => rank(a.id) - rank(b.id));
  const domain = new URL(story.url).hostname.replace(/^www\./, "");

  return (
    <div className="mx-auto grid max-w-[1240px] items-start gap-8 px-4 py-8 md:px-6 md:py-12 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="flex min-w-0 flex-col gap-8">
        <header className="flex flex-col gap-5">
          <div className="overflow-hidden rounded-container border border-border">
            <StoryImage image={story.image} sourceName={story.sourceName} community={story.community} large />
          </div>
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-text-muted">
              <Link href={`/communities/${story.community}`} className="font-mono text-text-subtle hover:text-text">
                {story.community}/
              </Link>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-text">{story.sourceName}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={story.publishedAt}>{STORY_DATE_LONG.format(new Date(story.publishedAt))}</time>
              <span className={`rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${label.className}`}>{label.text}</span>
            </p>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] md:text-[36px]">{story.title}</h1>
          </div>
          {/* On phones the sidebar is far below, so the two main actions sit here too. */}
          <div className="flex flex-wrap gap-2 lg:hidden">
            <ReadSourceLink url={story.url} domain={domain} />
            <ShareButtons title={story.title} path={`/news/${story.id}`} />
          </div>
        </header>

        {story.summary && (
          <section aria-labelledby="summary-title" className="flex flex-col gap-2 rounded-container border border-border bg-surface p-5 md:p-6">
            <h2 id="summary-title" className="text-[15px] font-semibold">
              From the source
            </h2>
            <p className="leading-relaxed text-text-muted">{story.summary}</p>
            <p className="text-[13px] text-text-subtle">From {story.sourceName}&apos;s own feed. The full story is on {domain}.</p>
          </section>
        )}

        {story.insights && <StoryNotes notes={story.insights} domain={domain} />}

        {resources.length > 0 && (
          <section aria-labelledby="resources-title" className="flex flex-col gap-3 rounded-container border border-border bg-surface p-5 md:p-6">
            <h2 id="resources-title" className="text-[15px] font-semibold">
              Official resources
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {resources.map((resource) => (
                <li key={resource.id}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2 text-[14px] text-text transition-colors hover:border-border-strong hover:bg-surface-muted"
                  >
                    {resource.title}
                    <span aria-hidden="true" className="text-text-subtle">↗</span>
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <StoryDiscussion storyId={story.id} initialComments={comments} />
      </article>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <section className="hidden flex-col gap-3 rounded-container border border-border bg-surface p-5 lg:flex">
          <h2 className="font-mono text-xs uppercase tracking-wider text-text-subtle">Source</h2>
          <p className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: communityColor(story.community) }} />
            <span className="font-medium">{story.sourceName}</span>
            <span className={`ml-auto rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${label.className}`}>{label.text}</span>
          </p>
          <ReadSourceLink url={story.url} domain={domain} wide />
        </section>

        <section className="hidden flex-col gap-3 rounded-container border border-border bg-surface p-5 lg:flex">
          <h2 className="font-mono text-xs uppercase tracking-wider text-text-subtle">Share</h2>
          <ShareButtons title={story.title} path={`/news/${story.id}`} />
        </section>

        <Link
          href={`/communities/${story.community}`}
          className="flex items-center gap-3 rounded-container border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <CommunityIcon slug={story.community} name={story.community} size={36} />
          <span className="flex flex-col">
            <span className="text-[13px] text-text-subtle">More talk in</span>
            <span className="font-mono">{story.community}/</span>
          </span>
          <span aria-hidden="true" className="ml-auto text-text-subtle">→</span>
        </Link>

        {related.length > 0 && (
          <section className="flex flex-col gap-1 rounded-container border border-border bg-surface p-5">
            <h2 className="mb-2 font-mono text-xs uppercase tracking-wider text-text-subtle">More in #{story.topic}</h2>
            <ul className="flex flex-col">
              {related.map((item) => (
                <li key={item.id} className="border-t border-border first:border-t-0">
                  <Link href={`/news/${item.id}`} className="group flex flex-col gap-1 py-3">
                    <span className="line-clamp-2 font-medium leading-snug group-hover:text-accent-text">{item.title}</span>
                    <span className="text-[12px] text-text-subtle">
                      {item.sourceName} · {STORY_DATE.format(new Date(item.publishedAt))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

function ReadSourceLink({ url, domain, wide }: { url: string; domain: string; wide?: boolean }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent transition-colors hover:bg-accent-hover ${wide ? "w-full" : ""}`}
    >
      Read on {domain} ↗<span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
