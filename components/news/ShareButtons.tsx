"use client";

import { useState, useSyncExternalStore } from "react";

type ShareButtonsProps = { title: string; path: string };

const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-control border border-border-strong px-3 text-[13px] text-text transition-colors hover:bg-surface-muted";

// Shares our story page (summary + discussion), not the source's page.
// The address is built in the browser, so it is right on every domain.
// The page address and the share sheet exist only in the browser. On the
// server these give null and false; React swaps in the real values after load.
const noSubscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => null;
// The phone's own share sheet (WhatsApp, Messages…), where the browser has one.
const browserCanShare = () => typeof navigator.share === "function";
const serverCanShare = () => false;

export function ShareButtons({ title, path }: ShareButtonsProps) {
  const origin = useSyncExternalStore(noSubscribe, browserOrigin, serverOrigin);
  const canShare = useSyncExternalStore(noSubscribe, browserCanShare, serverCanShare);
  const [copied, setCopied] = useState(false);
  const url = origin ? new URL(path, origin).href : null;

  async function share() {
    if (!url) return;
    try {
      await navigator.share({ title, url });
    } catch {
      // The user closed the share sheet: nothing to do.
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const encodedUrl = encodeURIComponent(url ?? "");
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap gap-2">
      {canShare && (
        <button type="button" onClick={share} className={`${BUTTON} border-accent bg-accent text-on-accent hover:bg-accent-hover`}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
          </svg>
          Share
        </button>
      )}
      <button type="button" onClick={copy} className={BUTTON} disabled={!url}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
      {url && (
        <>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className={BUTTON}
          >
            X<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className={BUTTON}
          >
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </>
      )}
    </div>
  );
}
