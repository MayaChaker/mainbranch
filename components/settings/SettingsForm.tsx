"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { TOPICS } from "@/constants/topics";
import { PROFILE_LIMITS } from "@/schemas/users";

export type SettingsValues = {
  name: string;
  username: string;
  headline: string;
  bio: string;
  skills: string[];
};

type Status = { kind: "idle" } | { kind: "saved"; username: string } | { kind: "error"; message: string };

const input =
  "w-full rounded-control border bg-surface px-3.5 py-2.5 text-text placeholder:text-text-subtle focus:outline-none";

// Only the fields that changed are sent, so a bio edit does not look like a name change.
function changes(initial: SettingsValues, values: SettingsValues) {
  const changed: Partial<SettingsValues> = {};
  for (const key of ["name", "username", "headline", "bio"] as const) {
    if (values[key].trim() !== initial[key]) changed[key] = values[key];
  }
  if ([...values.skills].sort().join() !== [...initial.skills].sort().join()) changed.skills = values.skills;
  return changed;
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const router = useRouter();
  const { update } = useSession();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [pending, setPending] = useState(false);

  const set = (field: keyof Omit<SettingsValues, "skills">) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setStatus({ kind: "idle" });
  };
  const border = (field: string) => (errors[field] ? "border-error-bg" : "border-border focus:border-accent");

  function toggleSkill(skill: string) {
    setStatus({ kind: "idle" });
    setValues((v) => ({
      ...v,
      skills: v.skills.includes(skill)
        ? v.skills.filter((s) => s !== skill)
        : v.skills.length < PROFILE_LIMITS.skills
          ? [...v.skills, skill]
          : v.skills,
    }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = changes(saved, values);
    setErrors({});
    if (Object.keys(body).length === 0) {
      setStatus({ kind: "saved", username: saved.username });
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors(data.fields ?? {});
        setStatus({ kind: "error", message: data.fields ? "Check the fields marked in red." : (data.error ?? "Could not save.") });
        return;
      }
      const next: SettingsValues = { ...data.user, username: data.user.username ?? "" };
      setSaved(next);
      setValues(next);
      // The session cookie holds the username for links like "Profile": ask the server for a fresh one.
      await update();
      router.refresh();
      setStatus({ kind: "saved", username: next.username });
    } catch {
      setStatus({ kind: "error", message: "Could not reach the server. Please try again." });
    } finally {
      setPending(false);
    }
  }

  const fieldError = (field: string) =>
    errors[field]?.[0] && (
      <p id={`${field}-error`} className="text-[13px] text-error-text">
        {errors[field]?.[0]}
      </p>
    );

  const textField = (field: "name" | "headline", label: string, max: number, hint?: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={field} className="font-medium">
        {label} {hint && <span className="font-normal text-text-subtle">{hint}</span>}
      </label>
      <input
        id={field}
        value={values[field]}
        onChange={(e) => set(field)(e.target.value)}
        maxLength={max}
        aria-invalid={Boolean(errors[field])}
        aria-describedby={errors[field] ? `${field}-error` : undefined}
        className={`${input} ${border(field)}`}
      />
      {fieldError(field)}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 px-5 py-5">
      {textField("name", "Display name", PROFILE_LIMITS.name.max)}

      <div className="flex flex-col gap-2">
        <label htmlFor="username" className="font-medium">
          Username <span className="font-normal text-text-subtle">your profile link</span>
        </label>
        <div className={`flex items-center rounded-control border bg-surface ${border("username")} focus-within:border-accent`}>
          <span className="pl-3.5 font-mono text-[13px] text-text-subtle">/profile/</span>
          <input
            id="username"
            value={values.username}
            onChange={(e) => set("username")(e.target.value.toLowerCase())}
            maxLength={20}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? "username-error" : "username-hint"}
            className="w-full bg-transparent py-2.5 pr-3.5 font-mono text-text focus:outline-none"
          />
        </div>
        {fieldError("username") || (
          <p id="username-hint" className="text-[13px] text-text-subtle">
            3 to 20 lowercase letters, numbers or dashes. Old links to your profile stop working when you change it.
          </p>
        )}
      </div>

      {textField("headline", "Headline", PROFILE_LIMITS.headline, "for example Full-stack developer")}

      <div className="flex flex-col gap-2">
        <label htmlFor="bio" className="font-medium">
          Bio <span className="font-normal text-text-subtle">up to {PROFILE_LIMITS.bio} characters</span>
        </label>
        <textarea
          id="bio"
          value={values.bio}
          onChange={(e) => set("bio")(e.target.value)}
          maxLength={PROFILE_LIMITS.bio}
          rows={3}
          aria-invalid={Boolean(errors.bio)}
          aria-describedby={errors.bio ? "bio-error" : undefined}
          className={`${input} resize-y ${border("bio")}`}
        />
        {fieldError("bio")}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">
          Skills <span className="font-normal text-text-subtle">up to {PROFILE_LIMITS.skills}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((skill) => {
            const on = values.skills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={on}
                onClick={() => toggleSkill(skill)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                  on ? "border-accent bg-accent-soft text-accent-text" : "border-border text-text-muted hover:border-border-strong"
                }`}
              >
                #{skill}
              </button>
            );
          })}
        </div>
        {fieldError("skills")}
      </fieldset>

      {status.kind === "error" && (
        <p role="alert" className="rounded-control border border-error-bg/30 bg-error-bg/5 px-3.5 py-2.5 text-[13px] text-error-text">
          {status.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
        {status.kind === "saved" && (
          <p role="status" className="mr-auto text-[13px] text-success-text">
            Saved.{" "}
            {status.username && (
              <Link href={`/profile/${status.username}`} className="font-medium underline">
                View your profile
              </Link>
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-control bg-accent px-5 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
