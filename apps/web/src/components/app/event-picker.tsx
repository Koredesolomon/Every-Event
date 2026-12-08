import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/app-shell";
import { ButtonLink, EmptyState } from "@/components/ui";
import { getEvents } from "@/lib/api";
import { formatDay } from "@/lib/format";

/** The sidebar entry for something that lives under one event: pick the event, or go straight in when there is only one. */
export async function EventPicker({ title, subtitle, path }: { title: string; subtitle: string; path: (id: string) => string }) {
  const events = (await getEvents()).filter((e) => e.status !== "draft");
  if (events.length === 1) redirect(path(events[0]!.id));
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      {events.length === 0 ? (
        <EmptyState
          title="No published events yet"
          action={
            <ButtonLink href="/events/new" className="mt-2">
              Create an event
            </ButtonLink>
          }
        >
          Publish an event and its {title.toLowerCase()} appear here.
        </EmptyState>
      ) : (
        <ul className="m-0 list-none p-0">
          {events.map((e) => (
            <li key={e.id} className="border-t border-line last:border-b">
              <Link href={path(e.id)} className="flex min-h-16 items-center gap-3 py-2.5 text-ink no-underline hover:text-ink">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.title}</span>
                  <span className="block text-small text-ink-muted">
                    {e.startsAt ? formatDay(e.startsAt) : "Date to be set"} · {e.registered} registered
                  </span>
                </span>
                <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
