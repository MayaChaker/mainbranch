import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { getSettingsUser } from "@/lib/users";
import { listPopularCommunities } from "@/lib/communities";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { SignOutButton } from "@/components/settings/SignOutButton";
import { Avatar } from "@/components/ui/Avatar";

export const metadata: Metadata = { title: "Settings — MainBranch" };

const PROVIDER_NAMES: Record<string, string> = { github: "GitHub", google: "Google" };

// Dynamic: the signed-in user's own data, including the email nobody else sees.
export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent("/settings")}`);

  await connectDB();
  const [user, sidebar] = await Promise.all([getSettingsUser(userId), listPopularCommunities(8)]);
  if (!user) redirect("/signin");

  const providers = user.providers.map((provider) => PROVIDER_NAMES[provider] ?? provider);

  return (
    <PageShell communities={sidebar}>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-text-muted">Manage your profile and account.</p>
      </div>

      <Panel title="Profile">
        <div className="flex items-center gap-4 border-b border-border px-5 py-4">
          <Avatar name={user.name || user.username || "Developer"} src={user.image} size={56} />
          <p className="text-[13px] text-text-muted">
            Your photo comes from {providers.join(" or ") || "your sign-in provider"}. Change it there and it updates the
            next time you sign in.
          </p>
        </div>
        <SettingsForm
          initial={{
            name: user.name,
            username: user.username ?? "",
            headline: user.headline,
            bio: user.bio,
            skills: user.skills,
          }}
        />
      </Panel>

      <Panel title="Account">
        <dl className="flex flex-col divide-y divide-border">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
            <dt className="text-text-muted">Email</dt>
            <dd className="font-mono text-[13px]">{user.email}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
            <dt className="text-text-muted">Signed in with</dt>
            <dd>{providers.join(", ") || "—"}</dd>
          </div>
        </dl>
        <div className="flex justify-end border-t border-border px-5 py-4">
          <SignOutButton />
        </div>
      </Panel>
    </PageShell>
  );
}
