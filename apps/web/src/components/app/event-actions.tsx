"use client";

import { Check, Copy, Pause, Pencil, Play, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EventStatus } from "@everyevent/shared";
import { Alert, Button, ButtonLink } from "@/components/ui";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  return (
    <Button
      variant="secondary"
      icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      onClick={async () => {
        await navigator.clipboard?.writeText(url).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

/** Edit, pause or resume registration, cancel. Cancelling asks first, because attendees are told. */
export function EventActions({ id, status }: { id: string; status: EventStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "pause" | "resume" | "cancel") {
    setBusy(action);
    setError(null);
    const response = await fetch(`/api/events/${id}/status`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    setBusy(null);
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as { message?: string } | null;
      return setError(body?.message ?? "We could not do that. Try again.");
    }
    setConfirmCancel(false);
    router.refresh();
  }

  const live = status === "published" || status === "paused";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <ButtonLink href={`/events/${id}/edit/details`} variant="secondary" icon={<Pencil size={16} aria-hidden="true" />}>
          Edit
        </ButtonLink>
        {status === "published" ? (
          <Button variant="secondary" loading={busy === "pause"} onClick={() => act("pause")} icon={<Pause size={16} aria-hidden="true" />}>
            Pause registration
          </Button>
        ) : null}
        {status === "paused" ? (
          <Button loading={busy === "resume"} onClick={() => act("resume")} icon={<Play size={16} aria-hidden="true" />}>
            Resume registration
          </Button>
        ) : null}
        {live ? (
          <Button variant="danger" onClick={() => setConfirmCancel(true)} icon={<XCircle size={16} aria-hidden="true" />}>
            Cancel event
          </Button>
        ) : null}
      </div>
      {confirmCancel ? (
        <Alert tone="warning" title="Cancel this event?">
          Registration closes and the event page says it is cancelled. This cannot be undone.
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="danger" loading={busy === "cancel"} onClick={() => act("cancel")}>
              Yes, cancel the event
            </Button>
            <Button variant="text" onClick={() => setConfirmCancel(false)}>
              Keep it
            </Button>
          </div>
        </Alert>
      ) : null}
      {error ? <Alert tone="error" title={error} /> : null}
    </div>
  );
}
