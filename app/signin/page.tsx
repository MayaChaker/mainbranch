import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { SignInPanel } from "./SignInPanel";

export const metadata: Metadata = {
  title: "Sign in — MainBranch",
};

function SignInPanelFallback() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-11" />
      <Skeleton className="h-11" />
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="flex justify-center px-4 py-14 md:py-20">
      <section className="flex w-full max-w-[400px] flex-col gap-6 rounded-container border border-border bg-surface p-8">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeLinecap="round" className="mb-2">
            <circle cx="6" cy="5" r="2.4" />
            <circle cx="6" cy="19" r="2.4" />
            <circle cx="18" cy="8" r="2.4" />
            <path d="M6 7.5v9M18 10.5c0 3.5-4 4.5-11 6" />
          </svg>
          <h1 className="text-xl font-semibold tracking-tight">Sign in to MainBranch</h1>
          <p className="text-text-muted">
            New here? Signing in creates your account.
          </p>
        </div>
        <Suspense fallback={<SignInPanelFallback />}>
          <SignInPanel />
        </Suspense>
        <p className="border-t border-border pt-4 text-center text-xs leading-relaxed text-text-subtle">
          We only receive your name, email and profile picture.
          <br />
          We never post anything for you.
        </p>
      </section>
    </div>
  );
}
