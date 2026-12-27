import Link from "next/link";
import { CommunityIcon } from "@/components/communities/CommunityIcon";
import type { CommunityListItem } from "@/lib/communities";
import { NavLink } from "./NavLink";

const ICONS = {
  home: "M3 10.5 12 4l9 6.5V20h-6v-6H9v6H3z",
  communities: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.5 2.6 3.5 5.2",
  bookmarks: "M6 3.5h12v17l-6-4.2-6 4.2z",
  posts: "M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4",
};

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export function SideNav({ communities }: { communities: CommunityListItem[] }) {
  return (
    <nav aria-label="Sections" className="flex flex-col gap-7">
      <div className="flex flex-col gap-0.5">
        <NavLink href="/"><Icon path={ICONS.home} />Home</NavLink>
        <NavLink href="/communities" exact={false}><Icon path={ICONS.communities} />Communities</NavLink>
        <NavLink href="/blogs" exact={false}><Icon path={ICONS.posts} />Posts</NavLink>
        <NavLink href="/bookmarks"><Icon path={ICONS.bookmarks} />Bookmarks</NavLink>
      </div>
      {communities.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
            Communities
          </p>
          {communities.map((community) => (
            <Link
              key={community.id}
              href={`/communities/${community.slug}`}
              className="flex items-center gap-3 rounded-md px-2.5 py-1.5 text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              <CommunityIcon slug={community.slug} name={community.name} size={26} />
              <span className="truncate">{community.name}</span>
            </Link>
          ))}
          <Link
            href="/communities"
            className="mt-1 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-accent-text hover:bg-surface-muted"
          >
            See all communities
          </Link>
        </div>
      )}
    </nav>
  );
}
