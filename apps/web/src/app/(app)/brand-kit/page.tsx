import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { can, DEFAULT_BRAND_KIT, type BrandKit } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { BrandKitForm } from "@/components/app/brand-kit-form";
import { Tabs } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Brand kit" };

async function Content() {
  const user = await requireUser();
  const role = user.organisation?.role;
  if (!can(role, "settings.manage")) redirect("/no-access");
  const kit = (await apiGet<BrandKit>("/organisation/brand-kit")) ?? DEFAULT_BRAND_KIT;
  return (
    <>
      <PageHeader title="Settings" subtitle="Your organisation, and the churches people can pick when they register." />
      <Tabs
        label="Settings"
        items={[
          { href: "/settings", label: "Organisation" },
          { href: "/brand-kit", label: "Brand kit", current: true },
          { href: "/payment-setup", label: "Paystack and bank" },
          { href: "/billing", label: "Plan and billing" },
        ]}
      />
      <p className="text-small text-ink-muted">Save your colours and heading font once. Any event can use them, on its page, ticket and emails.</p>
      <BrandKitForm initial={kit} canEdit />
    </>
  );
}

export default function BrandKitPage() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading brand kit…</p>}>
      <Content />
    </Suspense>
  );
}
