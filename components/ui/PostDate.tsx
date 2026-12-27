const format = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

// A fixed date, not "2 hours ago": pages are cached, so a relative time
// would be wrong until the next refresh.
export function PostDate({ date }: { date: string }) {
  return <time dateTime={date}>{format.format(new Date(date))}</time>;
}
