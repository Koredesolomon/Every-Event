import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { CheckInEventDto } from "@everyevent/shared";
import { SearchScreen } from "@/components/checkin/search-screen";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Check-in" };

async function Loaded({ params }: { params: Promise<{ event: string }> }) {
  const { event } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(event)) notFound();
  const found = await apiGet<CheckInEventDto>(`/checkin/events/${event}`);
  if (!found) notFound();
  return <SearchScreen event={found} />;
}

export default function Page(props: PageProps<"/check-in/[event]/search">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Loaded params={props.params} />
    </Suspense>
  );
}
