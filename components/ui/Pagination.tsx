import Link from "next/link";

type PaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
};

const linkClass =
  "rounded-control border border-border-strong bg-surface px-3 py-1.5 font-medium hover:border-accent hover:text-accent-text";

export function Pagination({ page, totalPages, hrefForPage }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between"
    >
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={linkClass}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-[13px] text-text-subtle">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={hrefForPage(page + 1)} className={linkClass}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
