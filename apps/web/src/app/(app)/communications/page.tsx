import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPicker } from "@/components/app/event-picker";

export const metadata: Metadata = { title: "Communications" };

export default function CommunicationsIndex() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <EventPicker title="Communications" subtitle="Choose an event to message its attendees." path={(id) => `/events/${id}/communications`} />
    </Suspense>
  );
}
