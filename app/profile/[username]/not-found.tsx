import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ProfileNotFound() {
  return (
    <div className="mx-auto my-10 max-w-xl rounded-container border border-border bg-surface px-6">
      <EmptyState
        title="This developer does not exist"
        description="The username may have changed, or the link is wrong."
        action={
          <Link href="/communities" className="font-medium text-accent-text hover:underline">
            Browse communities
          </Link>
        }
      />
    </div>
  );
}
