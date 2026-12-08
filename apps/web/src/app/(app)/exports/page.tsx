import type { Metadata } from "next";
import { Suspense } from "react";
import { can } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { ExportForm } from "@/components/app/export-form";
import { EmptyState } from "@/components/ui";
import { getEvents } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Exports" };

async function Content() {
  const [user, events] = await Promise.all([requireUser(), getEvents()]);
  const choices = events.filter((e) => e.status !== "draft").map((e) => ({ id: e.id, title: e.title }));
  const role = user.organisation?.role;
  return choices.length === 0 ? (
    <EmptyState title="No published events yet">Exports are for events people can register for.</EmptyState>
  ) : (
    <ExportForm events={choices} canPayments={can(role, "payments.read")} />
  );
}

export default function ExportsPage() {
  return (
    <>
      <PageHeader title="Exports" subtitle="Download your data any time. It always belongs to your church." />
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
