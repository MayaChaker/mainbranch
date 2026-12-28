import { getHomeData } from "@/lib/home";
import { Hero } from "@/components/home/Hero";
import { WhatsNew } from "@/components/news/WhatsNew";

export const revalidate = 300;

// The home page is the hero, then what is new in the tech world. Posts and
// communities have their own pages in the navbar (/blogs, /communities).
export default async function HomePage() {
  const { communities, postCounts, stories, storyCommentCounts } = await getHomeData();

  return (
    <>
      <Hero communities={communities} postCounts={postCounts} />

      <div className="mx-auto max-w-[1240px] px-4 py-10 md:px-6">
        <WhatsNew stories={stories} commentCounts={storyCommentCounts} />
      </div>
    </>
  );
}
