"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TOPICS } from "@/constants/topics";
import { LIMITS } from "@/schemas/posts";
import { Markdown } from "./Markdown";

type CommunityOption = { id: string; name: string };

export type PostFormValues = {
  title: string;
  excerpt: string;
  content: string;
  topics: string[];
  coverImage: string;
  communityId: string;
};

type PostFormProps =
  | { mode: "create"; communities: CommunityOption[]; initial?: undefined; postId?: undefined }
  | { mode: "edit"; communities?: undefined; initial: PostFormValues; postId: string };

const EMPTY: PostFormValues = { title: "", excerpt: "", content: "", topics: [], coverImage: "", communityId: "" };

const input =
  "w-full rounded-control border bg-surface px-3.5 py-2.5 text-text placeholder:text-text-subtle focus:outline-none";

export function PostForm(props: PostFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<PostFormValues>(
    props.initial ?? { ...EMPTY, communityId: props.communities?.[0]?.id ?? "" },
  );
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const set = (field: keyof PostFormValues) => (value: string) => setValues((v) => ({ ...v, [field]: value }));
  const border = (field: string) => (errors[field] ? "border-error-bg" : "border-border focus:border-accent");

  function toggleTopic(topic: string) {
    setValues((v) => ({
      ...v,
      topics: v.topics.includes(topic)
        ? v.topics.filter((t) => t !== topic)
        : v.topics.length < LIMITS.topics
          ? [...v.topics, topic]
          : v.topics,
    }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setMessage(null);
    const { communityId, ...rest } = values;
    void communityId; // a post never moves to another community
    const body = props.mode === "create" ? values : rest;
    try {
      const response = await fetch(props.mode === "create" ? "/api/posts" : `/api/posts/${props.postId}`, {
        method: props.mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors(data.fields ?? {});
        setMessage(data.fields ? "Check the fields marked in red." : (data.error ?? "Could not save the post."));
        return;
      }
      // A full load, so the cached post page shows the new version right away.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/blogs/${data.post.slug}`);
    } catch {
      setMessage("Could not reach the server. Please try again.");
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

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {props.mode === "create" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="communityId" className="font-medium">
            Community
          </label>
          <select
            id="communityId"
            value={values.communityId}
            onChange={(e) => set("communityId")(e.target.value)}
            className={`${input} ${border("communityId")}`}
          >
            {props.communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>
          {fieldError("communityId")}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="font-medium">
          Title
        </label>
        <input
          id="title"
          value={values.title}
          onChange={(e) => set("title")(e.target.value)}
          maxLength={LIMITS.title.max}
          placeholder="What did you learn?"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "title-error" : undefined}
          className={`${input} text-lg font-semibold ${border("title")}`}
        />
        {fieldError("title")}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="excerpt" className="font-medium">
          Summary <span className="font-normal text-text-subtle">shown in the feed</span>
        </label>
        <textarea
          id="excerpt"
          value={values.excerpt}
          onChange={(e) => set("excerpt")(e.target.value)}
          maxLength={LIMITS.excerpt.max}
          rows={2}
          aria-invalid={Boolean(errors.excerpt)}
          aria-describedby={errors.excerpt ? "excerpt-error" : undefined}
          className={`${input} resize-y ${border("excerpt")}`}
        />
        {fieldError("excerpt")}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="content" className="font-medium">
            Post <span className="font-normal text-text-subtle">Markdown</span>
          </label>
          <div role="tablist" aria-label="Editor mode" className="flex rounded-control border border-border p-0.5 text-[13px]">
            {(["write", "preview"] as const).map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                onClick={() => setTab(name)}
                className={`rounded-md px-3 py-1 capitalize ${tab === name ? "bg-surface-muted text-text" : "text-text-subtle hover:text-text"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        {tab === "write" ? (
          <textarea
            id="content"
            value={values.content}
            onChange={(e) => set("content")(e.target.value)}
            maxLength={LIMITS.content.max}
            rows={16}
            placeholder={"## Start with a heading\n\nWrite in Markdown. Code blocks use three backticks."}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? "content-error" : undefined}
            className={`${input} resize-y font-mono text-[13.5px] leading-relaxed ${border("content")}`}
          />
        ) : (
          <div className="min-h-[300px] rounded-control border border-border bg-surface p-5">
            {values.content.trim() ? <Markdown source={values.content} /> : <p className="text-text-subtle">Nothing to preview yet.</p>}
          </div>
        )}
        {fieldError("content")}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">
          Topics <span className="font-normal text-text-subtle">up to {LIMITS.topics}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((topic) => {
            const on = values.topics.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTopic(topic)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                  on ? "border-accent bg-accent-soft text-accent-text" : "border-border text-text-muted hover:border-border-strong"
                }`}
              >
                #{topic}
              </button>
            );
          })}
        </div>
        {fieldError("topics")}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="coverImage" className="font-medium">
          Cover image <span className="font-normal text-text-subtle">optional https link, for example from Unsplash</span>
        </label>
        <input
          id="coverImage"
          type="url"
          value={values.coverImage}
          onChange={(e) => set("coverImage")(e.target.value)}
          placeholder="https://images.unsplash.com/…"
          aria-invalid={Boolean(errors.coverImage)}
          aria-describedby={errors.coverImage ? "coverImage-error" : undefined}
          className={`${input} ${border("coverImage")}`}
        />
        {fieldError("coverImage")}
      </div>

      {message && (
        <p role="alert" className="rounded-control border border-error-bg/30 bg-error-bg/5 px-3.5 py-2.5 text-[13px] text-error-text">
          {message}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-control px-4 py-2.5 font-medium text-text-muted hover:text-text"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-control bg-accent px-5 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? "Saving…" : props.mode === "create" ? "Publish post" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
