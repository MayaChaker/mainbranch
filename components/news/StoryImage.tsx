"use client";

import { useState } from "react";
import { communityColor } from "@/components/communities/CommunityIcon";

type StoryImageProps = {
  image: string | null;
  sourceName: string;
  community: string;
  className?: string;
  // Larger text for the panel on the story page.
  large?: boolean;
};

// The image the source chose for the story. Without one, or when the source's
// site refuses to show it on other sites, a panel in the community colour.
export function StoryImage({ image, sourceName, community, className = "", large }: StoryImageProps) {
  const [failed, setFailed] = useState(false);
  const color = communityColor(community);

  if (image && !failed) {
    return (
      // A plain <img>: these come from many outside sites, and opening the
      // Next.js image optimizer to all of them would make it a free proxy.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        loading={large ? "eager" : "lazy"}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`aspect-video w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex aspect-video w-full flex-col justify-between p-5 ${className}`}
      style={{ backgroundColor: `${color}12` }}
    >
      <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
      <span className={`font-mono font-medium ${large ? "text-4xl" : "text-2xl"}`} style={{ color }}>
        {sourceName}
      </span>
    </div>
  );
}
