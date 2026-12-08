"use client";

import { Check, Download } from "lucide-react";
import { Pill } from "@/components/ui";
import { useCheckIn } from "@/lib/use-checkin";

export function EventDownloadBadge({ eventId }: { eventId: string }) {
  const { ready, store } = useCheckIn(eventId);
  if (!ready) return <span className="h-6" />;
  return store.downloadedAt ? (
    <Pill tone="success" icon={<Check size={14} aria-hidden="true" />} className="mt-1">
      List downloaded
    </Pill>
  ) : (
    <Pill tone="neutral" icon={<Download size={14} aria-hidden="true" />} className="mt-1">
      Not downloaded yet
    </Pill>
  );
}
