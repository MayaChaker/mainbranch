import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2 text-base font-bold tracking-tight text-text"
    >
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--accent-text)"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <circle cx="6" cy="5" r="2.4" />
        <circle cx="6" cy="19" r="2.4" />
        <circle cx="18" cy="8" r="2.4" />
        <path d="M6 7.5v9M18 10.5c0 3.5-4 4.5-11 6" />
      </svg>
      MainBranch
    </Link>
  );
}
