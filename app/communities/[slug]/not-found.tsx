import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CommunityNotFound() {
  return (
    <div className="mx-auto my-10 max-w-xl rounded-container border border-border bg-surface px-6">
      <EmptyState
        title="This community does not exist"
        description="The link may be old, or the name may be misspelled."
        action={
          <Link
            href="/communities"
            className="font-medium text-accent-text hover:underline"
          >
            See all communities
          </Link>
        }
      />
    </div>
  );
}
