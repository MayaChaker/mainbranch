import type { ReactNode } from "react";
import Image from "next/image";
import { communityColor } from "@/components/communities/CommunityIcon";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { AuthorLink } from "@/components/profile/AuthorLink";
import { PostDate } from "@/components/ui/PostDate";
import type { PostPreview } from "@/lib/posts";

// footer: optional extra line under the post, for example "Saved Dec 3 · Remove".
export function PostRow({ post, footer }: { post: PostPreview; footer?: ReactNode }) {
  return (
    <article className="flex gap-4 border-b border-border px-6 py-5 transition-colors last:border-b-0 hover:bg-surface-muted/60">
      <Avatar name={post.authorName} src={post.authorImage} size={40} square />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-text-subtle">
          <AuthorLink name={post.authorName} username={post.authorUsername} className="font-medium text-text" />
          <span>in</span>
          <Link
            href={`/communities/${post.community.slug}`}
            className="flex items-center gap-1.5 font-mono text-accent-text hover:underline"
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: communityColor(post.community.slug) }} />
            {post.community.slug}/
          </Link>
          <span aria-hidden="true">·</span>
          <PostDate date={post.createdAt} />
        </p>
        <h3 className="text-[17px] font-semibold leading-snug tracking-tight">
          <Link href={`/blogs/${post.slug}`} className="hover:text-accent-text">
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-2 leading-relaxed text-text-muted">{post.excerpt}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-text-subtle">
          {post.topics.length > 0 && (
            <span className="text-text-muted">{post.topics.slice(0, 3).map((topic) => `#${topic}`).join("  ")}</span>
          )}
          {/* One group, so on small screens "1 min read" never wraps alone onto its own line. */}
          <span className="ml-auto flex items-center gap-2 whitespace-nowrap">
            <span>
              {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{post.readMinutes} min read</span>
          </span>
        </div>
        {footer}
      </div>
      {post.coverImage && (
        <Image
          src={post.coverImage}
          alt=""
          width={176}
          height={112}
          sizes="176px"
          unoptimized={post.coverImage.startsWith("http")}
          className="hidden h-28 w-44 shrink-0 self-center rounded-control border border-border object-cover sm:block"
        />
      )}
    </article>
  );
}
