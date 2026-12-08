import { Tabs } from "@/components/ui";

const tabs = [
  { key: "", label: "Overview", path: (id: string) => `/events/${id}` },
  { key: "registrations", label: "Registrations", path: (id: string) => `/events/${id}/registrations` },
  { key: "check-in", label: "Check-in", path: (id: string) => `/check-in/${id}` },
  { key: "payments", label: "Payments", path: (id: string) => `/events/${id}/payments` },
  { key: "report", label: "Report", path: (id: string) => `/events/${id}/report` },
  { key: "communications", label: "Communications", path: (id: string) => `/events/${id}/communications` },
  { key: "settings", label: "Settings", path: (id: string) => `/events/${id}/settings` },
] as const;

export type EventTabKey = (typeof tabs)[number]["key"];

/** The tab row on every screen about one event. */
export function EventTabs({ id, current }: { id: string; current: EventTabKey }) {
  return <Tabs label="This event" items={tabs.map((t) => ({ href: t.path(id), label: t.label, current: t.key === current }))} />;
}
