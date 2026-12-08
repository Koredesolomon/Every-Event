import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { can, type EventDto, type TeamMember } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { TeamScreen } from "@/components/app/team-screen";
import { apiGet, getEvents } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Team" };

async function Content() {
  const user = await requireUser();
  if (!can(user.organisation?.role, "team.read")) redirect("/dashboard");
  const [members, events] = await Promise.all([apiGet<TeamMember[]>("/team"), getEvents()]);
  const choices = events.filter((e: EventDto) => e.status !== "draft").map((e) => ({ id: e.id, title: e.title }));
  const list = members ?? [];
  const accepted = list.filter((m) => m.status === "accepted").length;
  return (
    <>
      <PageHeader
        title="Team"
        subtitle={`${accepted} ${accepted === 1 ? "person works" : "people work"} on ${user.organisation?.name}. Only owners can change roles.`}
      />
      <TeamScreen members={list} events={choices} canManage={can(user.organisation?.role, "team.manage")} />
    </>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading your team…</p>}>
      <Content />
    </Suspense>
  );
}
