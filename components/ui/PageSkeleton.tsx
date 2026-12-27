import { Skeleton } from "@/components/ui/Skeleton";

// Same grid as PageShell (menu | content), so nothing jumps when the page arrives.
export function PageSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      className="mx-auto grid max-w-[1240px] items-start gap-8 px-4 py-8 md:px-6 lg:grid-cols-[232px_minmax(0,1fr)]"
    >
      <div className="hidden flex-col gap-3 lg:flex">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: rows }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    </div>
  );
}
