import type { Metadata } from "next";
import { Suspense } from "react";
import { readableOn, type CommunicationsDto } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { CommunicationsScreen } from "@/components/app/communications-screen";
import { EventTabs } from "@/components/app/event-tabs";
import { apiGet, getEvent } from "@/lib/api";

export const metadata: Metadata = { title: "Communications" };

async function Screen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [e, data] = await Promise.all([getEvent(id), apiGet<CommunicationsDto>(`/events/${id}/communications`)]);
  const custom = e.branding.mode === "custom";
  const main = custom ? e.branding.main : "#0f5c5c";
  return (
    <>
      <PageHeader title={e.title || "Untitled event"} subtitle="Write to the people who registered, and set automatic reminders." />
      <EventTabs id={id} current="communications" />
      {data ? (
        <CommunicationsScreen
          eventId={id}
          data={data}
          paid={e.type === "paid"}
          brand={{ main, on: readableOn(main).text, accent: custom ? e.branding.accent : "#c7db5a", host: e.hostedBy || "Your church", title: e.title }}
        />
      ) : null}
    </>
  );
}

export default function CommunicationsPage(props: PageProps<"/events/[id]/communications">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <Screen params={props.params} />
    </Suspense>
  );
}
