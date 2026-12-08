/** An .ics file for one event, so "Add to calendar" works in every calendar app. */
export function downloadCalendarFile(e: { title: string; startsAt: string; endsAt: string | null; venue: string; address: string; url: string }) {
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = e.endsAt ?? new Date(new Date(e.startsAt).getTime() + 2 * 60 * 60 * 1000).toISOString();
  const escape = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EveryEvent//EN",
    "BEGIN:VEVENT",
    `UID:${stamp(e.startsAt)}-${escape(e.title)}@everyevent`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.startsAt)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(e.title)}`,
    `LOCATION:${escape([e.venue, e.address].filter(Boolean).join(", "))}`,
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  link.download = `${e.title.replace(/[^\w]+/g, "-").toLowerCase() || "event"}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/** The phone's share sheet when there is one, otherwise the link goes on the clipboard. Returns what happened. */
export async function shareLink(title: string, url: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return "shared";
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
