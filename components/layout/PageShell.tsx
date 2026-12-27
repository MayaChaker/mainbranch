import type { ReactNode } from "react";
import type { CommunityListItem } from "@/lib/communities";
import { SideNav } from "./SideNav";

type PageShellProps = {
  communities: CommunityListItem[];
  aside?: ReactNode;
  children: ReactNode;
};

// One grid for every app page: menu | content | sidebar.
// The header uses the same columns, so its search lines up with the content.
export function PageShell({ communities, aside, children }: PageShellProps) {
  return (
    <div
      className={`mx-auto grid max-w-[1240px] items-start gap-8 px-4 py-8 md:px-6 lg:grid-cols-[232px_minmax(0,1fr)] ${
        aside ? "xl:grid-cols-[232px_minmax(0,1fr)_312px]" : ""
      }`}
    >
      <div className="sticky top-24 hidden lg:block">
        <SideNav communities={communities} />
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      {aside && (
        <aside className="sticky top-24 hidden flex-col gap-5 xl:flex">{aside}</aside>
      )}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-container border border-border bg-surface ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
