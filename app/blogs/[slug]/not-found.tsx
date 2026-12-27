import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function PostNotFound() {
  return (
    <div className="mx-auto my-10 max-w-xl rounded-container border border-border bg-surface px-6">
      <EmptyState
        title="This post does not exist"
        description="It may have been deleted, or the link is wrong."
        action={
          <Link href="/" className="font-medium text-accent-text hover:underline">
            Back to the latest posts
          </Link>
        }
      />
    </div>
  );
}
