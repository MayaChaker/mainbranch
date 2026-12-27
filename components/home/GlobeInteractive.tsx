"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

// three.js loads after the page, only in the browser.
const GlobeScene = dynamic(() => import("./GlobeScene"), { ssr: false });

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const subscribe = () => () => {};

function GlowFallback() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto aspect-square w-[78%] rounded-full bg-[radial-gradient(circle_at_35%_35%,#1d3c63,#050607_72%)] shadow-[0_0_80px_rgba(90,160,255,0.18)]"
    />
  );
}

// The flat glow shows on the server and without WebGL; the 3D globe everywhere else.
export function GlobeInteractive({ colors }: { colors: string[] }) {
  const webgl = useSyncExternalStore(subscribe, hasWebGL, () => false);

  return (
    <figure className="relative m-0 flex h-[560px] items-center justify-center">
      {webgl ? <GlobeScene colors={colors} /> : <GlowFallback />}
      <figcaption className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-xs text-text-subtle">
        drag to spin · Earth imagery: NASA
      </figcaption>
    </figure>
  );
}
