import type { Metadata } from "next";
import { Suspense } from "react";
import type { PaymentSettings } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { PaymentSetupForm } from "@/components/app/payment-setup-form";
import { Alert } from "@/components/ui";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Paystack and bank" };

async function Form() {
  const settings = (await apiGet<PaymentSettings>("/organisation/payment")) ?? { bankName: "", accountName: "", accountNumber: "" };
  return <PaymentSetupForm initial={settings} />;
}

export default function PaymentSetupPage() {
  return (
    <>
      <PageHeader title="Paystack and bank" subtitle="How people pay you for paid events." />
      <Alert tone="info" title="Bank transfer for now">
        People send the ticket price to this account and put a reference in the note. You confirm each payment, and their ticket is issued. Paystack for card payments comes later.
      </Alert>
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <Form />
      </Suspense>
    </>
  );
}
