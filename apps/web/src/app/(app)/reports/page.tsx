import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPicker } from "@/components/app/event-picker";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsIndex() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <EventPicker title="Reports" subtitle="Choose an event to see who came." path={(id) => `/events/${id}/report`} />
    </Suspense>
  );
}
