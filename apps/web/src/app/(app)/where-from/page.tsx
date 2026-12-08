import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPicker } from "@/components/app/event-picker";

export const metadata: Metadata = { title: "Where everyone came from" };

export default function WhereFromIndex() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <EventPicker title="Where everyone came from" subtitle="Choose an event to see its districts, zones and churches." path={(id) => `/events/${id}/report/where`} />
    </Suspense>
  );
}
