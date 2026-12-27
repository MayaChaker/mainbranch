import Link from "next/link";
import { communityColor } from "@/components/communities/CommunityIcon";
import type { CommunityListItem } from "@/lib/communities";
import { GlobeInteractive } from "./GlobeInteractive";

type HeroProps = {
  communities: CommunityListItem[];
  postCounts: Record<string, number>;
};

export function Hero({ communities, postCounts }: HeroProps) {
  const totalPosts = Object.values(postCounts).reduce((sum, count) => sum + count, 0);
  const names = communities.slice(0, 3).map((community) => community.name);

  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 py-10 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-6">
        <div className="flex flex-col gap-5">
          <h1 className="text-[44px] font-bold leading-[1.02] tracking-[-0.04em] md:text-[64px]">
            Where developers branch out.
          </h1>
          <p className="max-w-[480px] text-[17px] leading-relaxed text-text-muted">
            MainBranch has {communities.length} {communities.length === 1 ? "community" : "communities"}
            {names.length > 0 && <>, from {names.join(", ")}</>}. Anyone can read. Sign in with GitHub or Google
            to join one and write.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/communities"
              className="rounded-control bg-accent px-5 py-3 text-[15px] font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              Browse communities
            </Link>
            <Link
              href="/signin"
              className="rounded-control border border-border-strong px-5 py-3 text-[15px] font-medium transition-colors hover:border-text-subtle"
            >
              Sign in
            </Link>
          </div>
          <p className="font-mono text-xs text-text-subtle">
            {totalPosts} {totalPosts === 1 ? "post" : "posts"} on main
          </p>
        </div>
        <div className="hidden lg:block">
          <GlobeInteractive
            colors={communities.map((community) => communityColor(community.slug))}
          />
        </div>
      </div>
    </section>
  );
}
