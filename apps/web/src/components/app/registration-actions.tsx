"use client";

import { Ban, Check, LogIn, Send, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RegistrationStatus } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";

type Action = "confirm" | "reject" | "cancel" | "check-in" | "resend";

/** Calls one of the registration actions, then refreshes the page so the numbers are right. */
export function useRegistrationAction(id: string) {
  const router = useRouter();
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function run(action: Action, doneText?: string) {
    setBusy(action);
    setError(null);
    setDone(null);
    const response = await fetch(`/api/registrations/${id}/${action}`, { method: "POST" }).catch(() => null);
    setBusy(null);
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as { message?: string } | null;
      return setError(body?.message ?? "We could not do that. Try again.");
    }
    if (doneText) setDone(doneText);
    router.refresh();
  }
  return { busy, error, done, run };
}

/** Everything an organiser can do to one registration, offered only when it makes sense. */
export function RegistrationActions({ id, status, checkedIn, firstName, canPay, canManage }: { id: string; status: RegistrationStatus; checkedIn: boolean; firstName: string; canPay: boolean; canManage: boolean }) {
  const { busy, error, done, run } = useRegistrationAction(id);
  const [confirmCancel, setConfirmCancel] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {error ? <Alert tone="error" title={error} /> : null}
      {done ? <Alert tone="success" title={done} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {canPay && (status === "pending_transfer" || status === "payment_failed") ? (
          <Button loading={busy === "confirm"} onClick={() => run("confirm", `Confirmed. ${firstName}'s ticket is issued and emailed.`)} icon={<Check size={18} aria-hidden="true" />}>
            Confirm payment
          </Button>
        ) : null}
        {canPay && status === "pending_transfer" ? (
          <Button variant="secondary" loading={busy === "reject"} onClick={() => run("reject")} icon={<X size={18} aria-hidden="true" />}>
            Not received
          </Button>
        ) : null}
        {canManage && status === "confirmed" ? (
          <Button variant="secondary" loading={busy === "resend"} onClick={() => run("resend", "Ticket sent again.")} icon={<Send size={18} aria-hidden="true" />}>
            Resend ticket
          </Button>
        ) : null}
        {canManage && status === "confirmed" && !checkedIn ? (
          <Button variant="secondary" loading={busy === "check-in"} onClick={() => run("check-in", `${firstName} is checked in.`)} icon={<LogIn size={18} aria-hidden="true" />}>
            Mark as checked in
          </Button>
        ) : null}
        {canManage && status !== "cancelled" ? (
          <Button variant="danger" onClick={() => setConfirmCancel(true)} icon={<Ban size={18} aria-hidden="true" />}>
            Cancel ticket
          </Button>
        ) : null}
      </div>
      {confirmCancel ? (
        <Alert tone="warning" title={`Cancel ${firstName}'s ticket?`}>
          The QR code stops working at check-in and the space is freed. If they paid by bank transfer, you refund them yourself, outside EveryEvent.
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="danger" loading={busy === "cancel"} onClick={() => run("cancel")}>
              Yes, cancel the ticket
            </Button>
            <Button variant="text" onClick={() => setConfirmCancel(false)}>
              Keep it
            </Button>
          </div>
        </Alert>
      ) : null}
    </div>
  );
}
