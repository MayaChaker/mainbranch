import type { StoryNotes as Notes } from "@/lib/news/stories";

// Claude's notes on a story page. Always labelled as AI, with a pointer to
// the source: a summary can be wrong, the article is the reference.
export function StoryNotes({ notes, domain }: { notes: Notes; domain: string }) {
  return (
    <section aria-labelledby="notes-title" className="flex flex-col gap-6 rounded-container border border-border bg-surface p-5 md:p-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="notes-title" className="text-[15px] font-semibold">
            What it means
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#5C4A22] px-2 py-0.5 font-mono text-[11px] text-[#E5C07B]">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
            </svg>
            AI summary · check the source
          </span>
        </div>
        <p className="leading-relaxed text-text">{notes.meaning}</p>
      </div>

      {notes.advice.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-[15px] font-semibold">Advice for developers</h3>
          <ul className="flex flex-col gap-2">
            {notes.advice.map((item) => (
              <li key={item.audience + item.action} className="flex flex-col gap-0.5 rounded-control border border-border px-3.5 py-2.5">
                {item.audience && <span className="text-[13px] font-medium text-accent-text">{item.audience}</span>}
                <span className="leading-relaxed text-text-muted">{item.action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(notes.pros.length > 0 || notes.cons.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {notes.pros.length > 0 && <PointList title="The good" points={notes.pros} sign="+" className="text-accent-text" />}
          {notes.cons.length > 0 && <PointList title="Watch out" points={notes.cons} sign="−" className="text-[#E5C07B]" />}
        </div>
      )}

      <p className="border-t border-border pt-4 text-[13px] text-text-subtle">
        Written by Claude from the article on {domain}. It can be wrong: check the source before you act on it.
      </p>
    </section>
  );
}

function PointList({ title, points, sign, className }: { title: string; points: string[]; sign: string; className: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {points.map((point) => (
          <li key={point} className="flex gap-2 leading-relaxed text-text-muted">
            <span aria-hidden="true" className={`font-mono ${className}`}>
              {sign}
            </span>
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}
