"use client";

import { useState, type FormEvent } from "react";
import { paymentSettingsSchema, type PaymentSettings } from "@everyevent/shared";
import { Alert, Button, TextField } from "@/components/ui";

export function PaymentSetupForm({ initial }: { initial: PaymentSettings }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof PaymentSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = paymentSettingsSchema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    const response = await fetch("/api/organisation/payment", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
    }).catch(() => null);
    setBusy(false);
    if (response?.ok) setMessage({ tone: "success", text: "Saved. Paid events can now take registrations." });
    else {
      const body = (await response?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
      setErrors(body?.fieldErrors ?? {});
      setMessage({ tone: "error", text: body?.message ?? "We could not save. Try again." });
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-5">
      {message ? <Alert tone={message.tone} title={message.text} /> : null}
      <TextField label="Bank" value={values.bankName} onChange={set("bankName")} error={errors.bankName} />
      <TextField label="Account name" value={values.accountName} onChange={set("accountName")} error={errors.accountName} hint="Exactly as the bank shows it." />
      <TextField label="Account number" inputMode="numeric" maxLength={10} value={values.accountNumber} onChange={set("accountNumber")} error={errors.accountNumber} />
      <Button type="submit" size="lg" loading={busy} className="self-start">
        Save bank details
      </Button>
    </form>
  );
}
