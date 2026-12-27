import { PageSkeleton } from "@/components/ui/PageSkeleton";

// Dynamic page: shown while the server reads the database.
export default function Loading() {
  return <PageSkeleton label="Loading your bookmarks" />;
}
