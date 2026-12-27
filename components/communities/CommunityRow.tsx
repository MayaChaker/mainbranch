import Link from "next/link";
import { CommunityIcon } from "@/components/communities/CommunityIcon";
import type { CommunityListItem } from "@/lib/communities";

export function memberLabel(count: number) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "member" : "members"}`;
}

export function CommunityRow({ community }: { community: CommunityListItem }) {
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={`/communities/${community.slug}`}
        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <CommunityIcon slug={community.slug} name={community.name} size={44} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold">{community.name}</h2>
          <p className="truncate text-text-muted">{community.description}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-text-subtle">
            <span>{memberLabel(community.memberCount)}</span>
            {community.topics.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs">
                  {community.topics.slice(0, 3).map((topic) => `#${topic}`).join("  ")}
                </span>
              </>
            )}
          </p>
        </div>
        <span className="hidden shrink-0 rounded-control border border-border-strong px-3.5 py-1.5 font-medium transition-colors group-hover:border-accent group-hover:text-accent-text sm:inline">
          Open
        </span>
      </Link>
    </li>
  );
}
