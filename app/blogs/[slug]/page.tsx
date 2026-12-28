import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getPostBySlug } from "@/lib/posts";
import { listComments } from "@/lib/comments";
import { CommunityIcon } from "@/components/communities/CommunityIcon";
import { BookmarkButton } from "@/components/posts/BookmarkButton";
import { Comments } from "@/components/posts/Comments";
import { Markdown } from "@/components/posts/Markdown";
import { PostOwnerActions } from "@/components/posts/PostOwnerActions";
import { Avatar } from "@/components/ui/Avatar";
import { AuthorLink } from "@/components/profile/AuthorLink";
import { PostDate } from "@/components/ui/PostDate";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

async function loadPost(slug: string) {
  await connectDB();
  return getPostBySlug(slug);
}

export async function generateMetadata({ params }: PageProps<"/blogs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { title: "Post not found — MainBranch" };
  return { title: `${post.title} — MainBranch`, description: post.excerpt };
}

export default async function PostPage({ params }: PageProps<"/blogs/[slug]">) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();
  const comments = await listComments({ postId: post.id });

  return (
    <article className="mx-auto flex max-w-[760px] flex-col gap-8 px-4 py-10 md:px-6 md:py-14">
      <header className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
        <Link
          href={`/communities/${post.community.slug}`}
          className="flex w-fit items-center gap-2 rounded-full border border-border px-2.5 py-1 font-mono text-[13px] text-text-muted transition-colors hover:border-border-strong hover:text-text"
        >
          <CommunityIcon slug={post.community.slug} name={post.community.name} size={20} />
          {post.community.slug}/
        </Link>
          <PostOwnerActions postId={post.id} slug={post.slug} authorId={post.authorId} />
        </div>
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-0.03em] md:text-[44px]">{post.title}</h1>
        <p className="text-lg leading-relaxed text-text-muted">{post.excerpt}</p>
        <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
          <Avatar name={post.author.name} src={post.author.image} size={40} />
          <div className="flex min-w-0 flex-col">
            <AuthorLink name={post.author.name} username={post.author.username} className="font-medium" />
            <span className="text-[13px] text-text-subtle">
              {post.author.headline || (post.author.username ? `@${post.author.username}` : "Developer")}
            </span>
          </div>
          <p className="ml-auto flex items-center gap-2 font-mono text-xs text-text-subtle">
            <PostDate date={post.createdAt} />
            <span aria-hidden="true">·</span>
            {post.readMinutes} min read
          </p>
          <BookmarkButton postId={post.id} slug={post.slug} />
        </div>
      </header>

      {post.coverImage && (
        <Image
          src={post.coverImage}
          alt=""
          width={1200}
          height={630}
          priority
          unoptimized={post.coverImage.startsWith("http")}
          sizes="(max-width: 760px) 100vw, 760px"
          className="aspect-[1200/630] w-full rounded-container border border-border object-cover"
        />
      )}

      <Markdown source={post.content} />

      {post.topics.length > 0 && (
        <p className="flex flex-wrap gap-2 font-mono text-[13px] text-text-muted">
          {post.topics.map((topic) => (
            <span key={topic} className="rounded-md border border-border px-2 py-1">
              #{topic}
            </span>
          ))}
        </p>
      )}

      <Comments postId={post.id} slug={post.slug} initialComments={comments} />
    </article>
  );
}
