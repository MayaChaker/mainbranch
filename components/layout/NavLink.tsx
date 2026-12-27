"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

type NavLinkProps = {
  href: string;
  children: ReactNode;
  exact?: boolean;
  variant?: "side" | "top";
};

const styles = {
  side: {
    base: "flex items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors",
    active: "bg-surface-muted font-semibold text-text",
    idle: "text-text-muted hover:bg-surface-muted hover:text-text",
  },
  top: {
    base: "rounded-md px-2.5 py-1.5 transition-colors",
    active: "bg-surface-muted text-text",
    idle: "text-text-subtle hover:text-text",
  },
};

export function NavLink({ href, children, exact = true, variant = "side" }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = exact ? pathname === href : pathname.startsWith(href);
  const style = styles[variant];

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`${style.base} ${isActive ? style.active : style.idle}`}
    >
      {children}
    </Link>
  );
}
