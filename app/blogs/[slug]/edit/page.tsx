import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { getPostBySlug } from "@/lib/posts";
import { PostForm } from "@/components/posts/PostForm";
import { DeletePostButton } from "@/components/posts/PostOwnerActions";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Edit post — MainBranch" };

export default async function EditPostPage({ params }: PageProps<"/blogs/[slug]/edit">) {
  const { slug } = await params;
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent(`/blogs/${slug}/edit`)}`);

  await connectDB();
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  // A check for the page only; PATCH and DELETE check ownership again.
  if (post.authorId !== userId) {
    return (
      <div className="mx-auto my-10 max-w-xl rounded-container border border-border bg-surface px-6">
        <EmptyState
          title="You can only edit your own posts"
          description="This post belongs to someone else."
          action={<Link href={`/blogs/${post.slug}`} className="font-medium text-accent-text hover:underline">Back to the post</Link>}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-6 px-4 py-10 md:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Edit post</h1>
        <p className="text-text-muted">
          In <span className="font-mono text-accent-text">{post.community.slug}/</span>. The link stays the same after you change the title.
        </p>
      </div>
      <PostForm
        mode="edit"
        postId={post.id}
        initial={{
          title: post.title,
          excerpt: post.excerpt,
          content: post.content,
          topics: post.topics,
          coverImage: post.coverImage ?? "",
          communityId: "",
        }}
      />
      <DeletePostButton postId={post.id} />
    </div>
  );
}
