"use client";

import { Check, Info, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { isoToWat, watToIso, type EventPatch } from "@everyevent/shared";
import { Alert, Button, TextField, Toggle } from "@/components/ui";
import { StepFrame } from "../step-frame";
import { useWizard } from "../wizard-context";

type Row = { key: string; id?: string; name: string; price: string; limit: string };

const toRow = (t: { id: string; name: string; priceKobo: number; limit: number | null }): Row => ({
  key: t.id,
  id: t.id,
  name: t.name,
  price: t.priceKobo ? String(t.priceKobo / 100) : "",
  limit: t.limit ? String(t.limit) : "",
});

const nairaToKobo = (value: string) => Math.round(Number.parseFloat(value || "0") * 100);

export function RegistrationStep() {
  const { event } = useWizard();
  const paid = event?.type === "paid";
  const opens = isoToWat(event?.registrationOpensAt ?? null);
  const closes = isoToWat(event?.registrationClosesAt ?? null);
  const earlyEnds = isoToWat(event?.earlyBird.endsAt ?? null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [openDate, setOpenDate] = useState(opens.date);
  const [openTime, setOpenTime] = useState(opens.time || "08:00");
  const [closeDate, setCloseDate] = useState(closes.date);
  const [closeTime, setCloseTime] = useState(closes.time || "12:00");
  const [capacity, setCapacity] = useState(event?.capacity ? String(event.capacity) : "");
  const [group, setGroup] = useState(event?.groupRegistration ?? true);
  const [login, setLogin] = useState(event?.requireLogin ?? false);
  const [coupons, setCoupons] = useState(event?.acceptCoupons ?? true);
  const [rows, setRows] = useState<Row[]>(
    event?.ticketTypes.length ? event.ticketTypes.map(toRow) : [{ key: "new-0", name: "Adult", price: "", limit: "" }],
  );
  const [early, setEarly] = useState(event?.earlyBird.enabled ?? false);
  const [earlyPrice, setEarlyPrice] = useState(event?.earlyBird.priceKobo ? String(event.earlyBird.priceKobo / 100) : "");
  const [earlyDate, setEarlyDate] = useState(earlyEnds.date);

  const setRow = (key: string, change: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)));

  return (
    <StepFrame
      step="registration"
      title={paid ? "Set your ticket prices" : "Who can register, and when?"}
      onFieldErrors={setErrors}
      collect={() => {
        const cap = Number.parseInt(capacity, 10);
        if (!cap || cap < 1) return { error: "Say how many spaces there are." };
        const patch: EventPatch = {
          registrationOpensAt: openDate ? watToIso(openDate, openTime) : null,
          registrationClosesAt: closeDate ? watToIso(closeDate, closeTime) : null,
          capacity: cap,
          groupRegistration: group,
          requireLogin: login,
        };
        if (paid) {
          const named = rows.filter((r) => r.name.trim() || r.price);
          if (named.length === 0) return { error: "Add at least one ticket type." };
          if (named.some((r) => !r.name.trim())) return { error: "Every ticket needs a name." };
          if (named.some((r) => nairaToKobo(r.price) <= 0)) return { error: "Every ticket needs a price above ₦0." };
          if (early && (nairaToKobo(earlyPrice) <= 0 || !earlyDate)) return { error: "Set the early-bird price and the day it ends." };
          patch.ticketTypes = named.map((r) => ({
            id: r.id,
            name: r.name,
            priceKobo: nairaToKobo(r.price),
            limit: r.limit ? Number.parseInt(r.limit, 10) || null : null,
          }));
          patch.earlyBird = { enabled: early, priceKobo: nairaToKobo(earlyPrice), endsAt: early ? watToIso(earlyDate, "23:59") : null };
          patch.acceptCoupons = coupons;
        }
        return { patch };
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex gap-2">
          <TextField label="Registration opens" type="date" value={openDate} onChange={(e) => setOpenDate(e.target.value)} className="flex-1" />
          <TextField label="At" type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} className="w-[8.5rem]" />
        </div>
        <div className="flex gap-2">
          <TextField label="Registration closes" type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} error={errors.registrationClosesAt} className="flex-1" />
          <TextField label="At" type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} className="w-[8.5rem]" />
        </div>
      </div>
      <TextField
        label="Number of spaces"
        type="number"
        min={1}
        value={capacity}
        onChange={(e) => setCapacity(e.target.value)}
        error={errors.capacity}
        hint="When all spaces are taken, the event page shows “Sold out”. No one is ever registered beyond this number."
      />

      {paid ? (
        <section aria-labelledby="tickets" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="tickets" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
              Ticket types
            </h2>
            {capacity ? <span className="text-small text-ink-muted">Total spaces: {capacity}</span> : null}
          </div>
          {rows.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[1fr_1fr] gap-3 rounded-md border border-line bg-card p-3 sm:grid-cols-[2fr_1.2fr_1fr_auto] sm:items-end">
              <TextField label="Ticket type" value={r.name} onChange={(e) => setRow(r.key, { name: e.target.value })} className="col-span-2 sm:col-span-1" />
              <TextField label="Price (₦)" inputMode="decimal" value={r.price} onChange={(e) => setRow(r.key, { price: e.target.value.replace(/[^\d.]/g, "") })} />
              <TextField label="Limit" inputMode="numeric" value={r.limit} placeholder="None" onChange={(e) => setRow(r.key, { limit: e.target.value.replace(/\D/g, "") })} />
              <Button
                variant="text"
                aria-label={`Remove ticket ${i + 1}`}
                disabled={rows.length === 1}
                onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                className="col-span-2 sm:col-span-1"
                icon={<Trash2 size={18} aria-hidden="true" />}
              >
                <span className="sm:sr-only">Remove</span>
              </Button>
            </div>
          ))}
          <Button
            variant="secondary"
            className="self-start"
            icon={<Plus size={18} aria-hidden="true" />}
            onClick={() => setRows((rs) => [...rs, { key: `new-${rs.length}-${Date.now()}`, name: "", price: "", limit: "" }])}
          >
            Add ticket type
          </Button>

          <div className="border-y border-line">
            <Toggle label="Early-bird price" description="A lower price on the first ticket type, until a date you choose." checked={early} onChange={setEarly} />
            {early ? (
              <div className="grid grid-cols-1 gap-4 pb-4 sm:grid-cols-2">
                <TextField label={`Early-bird ${rows[0]?.name || "first ticket"} price (₦)`} inputMode="decimal" value={earlyPrice} onChange={(e) => setEarlyPrice(e.target.value.replace(/[^\d.]/g, ""))} />
                <TextField label="Early-bird ends" type="date" value={earlyDate} onChange={(e) => setEarlyDate(e.target.value)} />
              </div>
            ) : null}
            <div className="border-t border-line">
              <Toggle label="Accept coupon codes" description="Create codes later under Coupons." checked={coupons} onChange={setCoupons} />
            </div>
          </div>
          <Alert tone="info" title="Paystack isn't connected yet">
            People will pay by bank transfer and you confirm each payment.
          </Alert>
        </section>
      ) : null}

      <div className="border-y border-line">
        <Toggle label="Allow group registration" description="A group leader can register up to 200 people at once. Each person still gets their own ticket." checked={group} onChange={setGroup} />
        <div className="border-t border-line">
          <Toggle label="Require login to register" description="Off by default. Most people register without an account." checked={login} onChange={setLogin} />
        </div>
      </div>

      {!paid ? (
        <div className="flex gap-3 rounded-md bg-checked-in-soft px-4 py-3 text-small text-checked-in">
          <Check size={20} aria-hidden="true" className="shrink-0" />
          <span>
            <strong>This is a free event.</strong> There is no price and no payment step for the people who register.
          </span>
        </div>
      ) : (
        <p className="flex gap-2 text-small text-ink-muted">
          <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          Prices are in naira and shown to attendees exactly as written here.
        </p>
      )}
    </StepFrame>
  );
}
