import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { can, type OrgProfile, type OrgUnit } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { HierarchyManager, ProfileForm } from "@/components/app/settings-screen";
import { Tabs } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

async function Content() {
  const user = await requireUser();
  const role = user.organisation?.role;
  if (!can(role, "hierarchy.manage") && !can(role, "settings.manage")) redirect("/dashboard");
  const [profile, units] = await Promise.all([apiGet<OrgProfile>("/organisation/profile"), apiGet<OrgUnit[]>("/organisation/units")]);
  return (
    <>
      <PageHeader title="Settings" subtitle="Your organisation, and the churches people can pick when they register." />
      <Tabs
        label="Settings"
        items={[
          { href: "/settings", label: "Organisation", current: true },
          ...(can(role, "settings.manage")
            ? [
                { href: "/brand-kit", label: "Brand kit" },
                { href: "/payment-setup", label: "Paystack and bank" },
                { href: "/billing", label: "Plan and billing" },
              ]
            : []),
        ]}
      />
      <section aria-labelledby="profile" className="flex flex-col gap-4">
        <h2 id="profile" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Organisation profile
        </h2>
        <ProfileForm initial={profile ?? { name: user.organisation?.name ?? "", contactEmail: "", phone: "", address: "" }} canEdit={can(role, "settings.manage")} />
      </section>
      <section aria-labelledby="units" className="flex flex-col gap-3 border-t border-line pt-6">
        <div>
          <h2 id="units" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Districts, zones and churches
          </h2>
          <p className="text-small text-ink-muted">
            This is the list people pick from when they register, so your reports by zone and church are always correct. Renaming is safe: past registrations keep their place in reports.
          </p>
        </div>
        <HierarchyManager units={units ?? []} canEdit={can(role, "hierarchy.manage")} />
      </section>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading settings…</p>}>
      <Content />
    </Suspense>
  );
}
