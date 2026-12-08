import { Check, Lock } from "lucide-react";
import type { EventStatus } from "@everyevent/shared";
import { Pill } from "@/components/ui";

const icon = { size: 14, "aria-hidden": true } as const;

/** Status is words plus a shape, never colour alone. */
export function EventStatusPill({ status }: { status: EventStatus }) {
  switch (status) {
    case "published":
      return <Pill tone="success" icon={<Check {...icon} />}>Published</Pill>;
    case "paused":
      return <Pill tone="warning" icon={<Lock {...icon} />}>Registration paused</Pill>;
    case "draft":
      return <Pill tone="draft">Draft</Pill>;
    case "ended":
      return <Pill tone="neutral">Ended</Pill>;
    case "cancelled":
      return <Pill tone="error">Cancelled</Pill>;
  }
}
