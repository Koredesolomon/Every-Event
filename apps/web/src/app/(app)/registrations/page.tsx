import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPicker } from "@/components/app/event-picker";

export const metadata: Metadata = { title: "Registrations" };

export default function RegistrationsIndex() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <EventPicker title="Registrations" subtitle="Choose an event to see who registered." path={(id) => `/events/${id}/registrations`} />
    </Suspense>
  );
}
