import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function StoryNotFound() {
  return (
    <div className="mx-auto my-10 max-w-xl rounded-container border border-border bg-surface px-6">
      <EmptyState
        title="This story does not exist"
        description="The link may be wrong, or the story was removed."
        action={
          <Link href="/" className="font-medium text-accent-text hover:underline">
            Back to what&apos;s new
          </Link>
        }
      />
    </div>
  );
}
