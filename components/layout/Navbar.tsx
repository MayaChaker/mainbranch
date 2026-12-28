import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { AuthStatus } from "./AuthStatus";
import { NavLink } from "./NavLink";
import { NotificationBell } from "@/components/notifications/NotificationBell";

// Same columns as PageShell, so on app pages the search sits above the content.
export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-[1240px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-4 md:px-6 lg:grid-cols-[232px_minmax(0,1fr)_auto] lg:gap-8">
        <Logo />
        <div className="hidden items-center gap-6 md:flex">
          <nav aria-label="Main" className="hidden items-center gap-1 font-mono text-[13px] lg:flex">
            <NavLink href="/" variant="top">~/feed</NavLink>
            <NavLink href="/communities" exact={false} variant="top">~/communities</NavLink>
            <NavLink href="/blogs" exact={false} variant="top">~/posts</NavLink>
          </nav>
          <form
            action="/search"
            role="search"
            className="flex w-full max-w-[360px] items-center gap-2.5 rounded-control border border-border bg-surface px-3.5 py-2 font-mono text-[13px] text-text-subtle transition-colors focus-within:border-accent"
          >
            <span aria-hidden="true" className="text-accent-text">❯</span>
            <label htmlFor="site-search" className="sr-only">
              Search MainBranch
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              maxLength={50}
              placeholder="grep anything"
              className="w-full bg-transparent text-text placeholder:text-text-subtle focus:outline-none"
            />
          </form>
        </div>
        <div className="col-start-3 flex items-center justify-end gap-2.5">
          <NotificationBell />
          <div className="hidden items-center gap-2.5 md:flex">
            <AuthStatus />
          </div>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
