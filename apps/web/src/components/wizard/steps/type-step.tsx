"use client";

import { Check, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Pill } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useWizard } from "../wizard-context";

const options = [
  { value: "free", title: "Free event", pill: <Pill tone="free">Free</Pill>, text: "No price and no payment step. People register and get a QR ticket straight away." },
  { value: "paid", title: "Paid event", pill: <Pill tone="neutral">Paid</Pill>, text: "Set one or more ticket prices. People pay once, by Paystack or bank transfer, and the ticket is issued after payment." },
] as const;

export function TypeStep() {
  const router = useRouter();
  const { event, draftType, setDraftType, save } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = (event?.registered ?? 0) > 0;
  const value = event?.type === undefined ? draftType : (draftType ?? event.type);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (event) {
      const result = await save({ type: value });
      setBusy(false);
      if (!result.ok) return setError(result.message);
      return router.push(`/events/${event.id}/edit/details`);
    }
    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: value }),
      });
      const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
      if (!response.ok || !body?.id) {
        setError(body?.message ?? "We could not start the event. Try again.");
        setBusy(false);
        return;
      }
      router.push(`/events/${body.id}/edit/details`);
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-6">
      <div className="flex max-w-[560px] flex-1 flex-col gap-6">
        <h1 className="text-h1">What kind of event is it?</h1>
        <p className="-mt-3 text-ink-muted">How will people join this event?</p>
        {error ? <Alert tone="error" title={error} /> : null}
        <fieldset className="m-0 flex flex-col gap-4 border-0 p-0" disabled={locked}>
          <legend className="sr-only">Event type</legend>
          {options.map((o) => {
            const selected = value === o.value;
            return (
              <label
                key={o.value}
                className={cn(
                  "flex cursor-pointer items-start gap-4 rounded-md bg-card p-[22px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal",
                  selected ? "border-2 border-teal" : "border border-line-strong p-[23px]",
                )}
              >
                <input type="radio" name="type" value={o.value} checked={selected} onChange={() => setDraftType(o.value)} className="sr-only" />
                <span
                  aria-hidden="true"
                  className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", selected ? "bg-teal text-on-teal" : "border-2 border-line-strong")}
                >
                  {selected ? <Check size={14} strokeWidth={3} /> : null}
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2.5">
                    <span className="font-display text-h2">{o.title}</span>
                    {o.pill}
                  </span>
                  <span className="text-small text-ink-muted">{o.text}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className="flex gap-3 rounded-md bg-surface-200 px-4 py-3 text-small">
          <Lock size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-teal" />
          <span>
            <strong>You can&apos;t change this later.</strong>{" "}
            {locked
              ? "Someone has registered, so the type is locked."
              : "Once the first person registers, the type is locked. Until then you can switch it."}
          </span>
        </div>
      </div>
      <div className="flex max-w-[560px] items-center justify-end border-t border-line pt-4">
        <Button type="submit" size="lg" loading={busy} className="min-w-[140px]">
          Continue
        </Button>
      </div>
    </form>
  );
}
