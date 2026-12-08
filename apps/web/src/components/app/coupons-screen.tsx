"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CouponDto } from "@everyevent/shared";
import { Alert, Button, CellPrimary, DataHead, DataRow, DataTable, EmptyState, Pill, SelectField, TextField } from "@/components/ui";
import { formatDay, naira } from "@/lib/format";
import { watToIso } from "@everyevent/shared";

type Choice = { id: string; title: string };
const COLS = "1.3fr 1fr 1fr 1fr 1fr 120px";

const describe = (c: Pick<CouponDto, "kind" | "value">) => (c.kind === "percent" ? `${c.value}% off` : `${naira(c.value)} off`);

function state(c: CouponDto): { label: string; tone: "success" | "neutral" | "warning" } {
  if (!c.active) return { label: "Off", tone: "neutral" };
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { label: "Expired", tone: "warning" };
  if (c.maxUses !== null && c.uses >= c.maxUses) return { label: "Used up", tone: "warning" };
  return { label: "Active", tone: "success" };
}

export function CouponsScreen({ coupons, events, canEdit }: { coupons: CouponDto[]; events: Choice[]; canEdit: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState({ code: "", kind: "percent", amount: "", eventId: "", maxUses: "", expires: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const titleOf = (id: string) => events.find((e) => e.id === id)?.title ?? "One event";

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(v.amount);
    const value = v.kind === "percent" ? n : Math.round(n * 100);
    const expiresAt = v.expires ? watToIso(v.expires, "23:59") : null;
    setBusy(true);
    setMessage(null);
    const r = await fetch("/api/coupons", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: v.code, kind: v.kind, value: Number.isFinite(value) ? value : 0, eventIds: v.eventId ? [v.eventId] : [], maxUses: v.maxUses ? Number(v.maxUses) : null, expiresAt }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setAdding(false);
      setErrors({});
      setV({ code: "", kind: "percent", amount: "", eventId: "", maxUses: "", expires: "" });
      return router.refresh();
    }
    const body = (await r?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
    setErrors({ ...body?.fieldErrors, ...(body?.fieldErrors?.value ? { amount: body.fieldErrors.value } : {}) });
    setMessage(body?.message ?? "We could not save that. Try again.");
  }

  async function toggle(c: CouponDto) {
    await fetch(`/api/coupons/${c.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ active: !c.active }) });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {canEdit && !adding ? (
        <Button className="self-start" icon={<Plus size={18} aria-hidden="true" />} onClick={() => setAdding(true)} disabled={events.length === 0}>
          New coupon
        </Button>
      ) : null}
      {events.length === 0 ? <Alert tone="info" title="Coupons work on paid events. Create a paid event first." /> : null}

      {adding ? (
        <form noValidate onSubmit={create} className="flex max-w-[560px] flex-col gap-4 rounded-md border border-line bg-card p-4">
          {message ? <Alert tone="error" title={message} /> : null}
          <TextField label="Code" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} error={errors.code} hint="What people type, like YOUTH10. Not case sensitive." autoComplete="off" />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Type" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}>
              <option value="percent">Percentage off</option>
              <option value="fixed">Naira off the total</option>
            </SelectField>
            <TextField label={v.kind === "percent" ? "Percent" : "Amount (₦)"} inputMode="decimal" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} error={errors.amount} />
          </div>
          <SelectField label="Works on" value={v.eventId} onChange={(e) => setV({ ...v, eventId: e.target.value })}>
            <option value="">All my paid events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Uses allowed" inputMode="numeric" value={v.maxUses} onChange={(e) => setV({ ...v, maxUses: e.target.value })} error={errors.maxUses} hint="Leave blank for no limit." />
            <TextField label="Last day" type="date" value={v.expires} onChange={(e) => setV({ ...v, expires: e.target.value })} hint="Blank means no end date." />
          </div>
          <p className="text-small text-ink-muted">An event also needs “Accept coupons” switched on in its registration settings.</p>
          <div className="flex gap-3">
            <Button type="submit" size="lg" loading={busy}>
              Create coupon
            </Button>
            <Button variant="text" size="lg" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {coupons.length === 0 ? (
        <EmptyState title="No coupons yet">Make a code like YOUTH10 for a group, a speaker list or an early supporter.</EmptyState>
      ) : (
        <DataTable>
          <DataHead columns={COLS}>
            <div>Code</div>
            <div>Discount</div>
            <div>Works on</div>
            <div>Used</div>
            <div>Saved for people</div>
            <div>Status</div>
          </DataHead>
          {coupons.map((c) => {
            const s = state(c);
            return (
              <DataRow key={c.id} columns={COLS}>
                <CellPrimary title={c.code} subtitle={c.expiresAt ? `Ends ${formatDay(c.expiresAt)}` : "No end date"} />
                <div>{describe(c)}</div>
                <div className="text-small">{c.eventIds.length === 0 ? "All paid events" : c.eventIds.length === 1 ? titleOf(c.eventIds[0]!) : `${c.eventIds.length} events`}</div>
                <div className="tabular">
                  {c.uses}
                  {c.maxUses !== null ? ` of ${c.maxUses}` : ""}
                </div>
                <div className="tabular">{naira(c.savedKobo)}</div>
                <div className="flex flex-col items-start gap-1">
                  <Pill tone={s.tone}>{s.label}</Pill>
                  {canEdit ? (
                    <Button variant="text" className="min-h-0 px-0 text-small" onClick={() => toggle(c)}>
                      {c.active ? "Turn off" : "Turn on"}
                    </Button>
                  ) : null}
                </div>
              </DataRow>
            );
          })}
        </DataTable>
      )}
    </div>
  );
}
