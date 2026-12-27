import Link from "next/link";

// A name that opens the developer's profile. Old accounts without a username stay plain text.
export function AuthorLink({ name, username, className = "" }: { name: string; username: string | null; className?: string }) {
  if (!username) return <span className={className}>{name}</span>;
  return (
    <Link href={`/profile/${username}`} className={`hover:text-accent-text hover:underline ${className}`}>
      {name}
    </Link>
  );
}
