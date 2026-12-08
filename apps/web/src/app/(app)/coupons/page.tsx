import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { can, type CouponDto } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { CouponsScreen } from "@/components/app/coupons-screen";
import { apiGet, getEvents } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Coupons" };

async function Content() {
  const user = await requireUser();
  const role = user.organisation?.role;
  if (!can(role, "payments.read")) redirect("/no-access");
  const [coupons, events] = await Promise.all([apiGet<CouponDto[]>("/coupons"), getEvents()]);
  const paid = events.filter((e) => e.type === "paid").map((e) => ({ id: e.id, title: e.title }));
  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes for paid events. People type the code on the registration form." />
      <CouponsScreen coupons={coupons ?? []} events={paid} canEdit={can(role, "events.write")} />
    </>
  );
}

export default function CouponsPage() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading coupons…</p>}>
      <Content />
    </Suspense>
  );
}
