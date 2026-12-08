"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import type { PaymentRow } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { formatWhen, naira } from "@/lib/format";
import { useRegistrationAction } from "./registration-actions";

function Row({ p, eventId }: { p: PaymentRow; eventId: string }) {
  const { busy, error, run } = useRegistrationAction(p.id);
  return (
    <li className="flex flex-col gap-3 border-t border-line py-3 first:border-t-0 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <Link href={`/events/${eventId}/registrations/${p.id}`} className="font-semibold">
          {p.name}
        </Link>
        <div className="text-small text-ink-muted">
          Reference <strong className="text-ink tabular-nums">{p.reference ?? "none"}</strong> · registered {formatWhen(p.registeredAt)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[18px] leading-6 font-semibold tabular-nums">{naira(p.amountKobo)}</span>
        <Button loading={busy === "confirm"} onClick={() => run("confirm")} icon={<Check size={16} aria-hidden="true" />}>
          Confirm
        </Button>
        <Button variant="secondary" loading={busy === "reject"} onClick={() => run("reject")} icon={<X size={16} aria-hidden="true" />}>
          Not received
        </Button>
      </div>
      {error ? <Alert tone="error" title={error} className="md:basis-full" /> : null}
    </li>
  );
}

/** Bank transfers people say they sent. Check the bank app, then confirm each one. */
export function WaitingTransfers({ rows, eventId }: { rows: PaymentRow[]; eventId: string }) {
  return (
    <ul className="m-0 list-none rounded-md border border-line bg-card px-4 py-1">
      {rows.map((p) => (
        <Row key={p.id} p={p} eventId={eventId} />
      ))}
    </ul>
  );
}
