import type { Metadata } from "next";
import { Suspense } from "react";
import { EventPicker } from "@/components/app/event-picker";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsIndex() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <EventPicker title="Payments" subtitle="Choose an event to see its payments." path={(id) => `/events/${id}/payments`} />
    </Suspense>
  );
}
