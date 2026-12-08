import { Construction } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { EventTabs } from "@/components/app/event-tabs";
import { EmptyState } from "@/components/ui";
import { getEvent } from "@/lib/api";

export const metadata: Metadata = { title: "Event" };

const names: Record<string, string> = { settings: "Settings" };

async function Tab({ params }: { params: Promise<{ id: string; tab: string }> }) {
  const { id, tab } = await params;
  const label = names[tab];
  if (!label) notFound();
  const e = await getEvent(id);
  return (
    <>
      <PageHeader title={e.title || "Untitled event"} />
      <EventTabs id={id} current={tab as "settings"} />
      <EmptyState title={`${label} is coming soon`} icon={<Construction size={28} aria-hidden="true" />}>
        It is designed and will be built next.
      </EmptyState>
    </>
  );
}

export default function EventTabPage(props: PageProps<"/events/[id]/[tab]">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <Tab params={props.params} />
    </Suspense>
  );
}
