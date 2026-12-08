"use client";

import { ChevronRight, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrgProfile, OrgUnit, OrgUnitKind } from "@everyevent/shared";
import { orgProfileSchema } from "@everyevent/shared";
import { Alert, Button, TextAreaField, TextField } from "@/components/ui";

async function call(path: string, method: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  const json = (await response?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string>; added?: number } | null;
  if (response?.ok) return { ok: true as const, json };
  return { ok: false as const, message: json?.message ?? "We could not do that. Try again.", fieldErrors: json?.fieldErrors ?? {} };
}

export function ProfileForm({ initial, canEdit }: { initial: OrgProfile; canEdit: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof OrgProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = orgProfileSchema.safeParse(v);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      return setErrors(next);
    }
    setErrors({});
    setBusy(true);
    const r = await call("organisation/profile", "PUT", parsed.data);
    setBusy(false);
    if (r.ok) {
      setNotice({ tone: "success", text: "Saved." });
      router.refresh();
    } else {
      setErrors(r.fieldErrors);
      setNotice({ tone: "error", text: r.message });
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-[560px] flex-col gap-4">
      {notice ? <Alert tone={notice.tone} title={notice.text} /> : null}
      <TextField label="Organisation name" value={v.name} onChange={set("name")} error={errors.name} disabled={!canEdit} />
      <TextField label="Contact email" type="email" value={v.contactEmail} onChange={set("contactEmail")} error={errors.contactEmail} disabled={!canEdit} hint="Shown to people who need to reach you about an event." />
      <TextField label="Phone" type="tel" value={v.phone} onChange={set("phone")} disabled={!canEdit} />
      <TextField label="Time zone" value="West Africa Time (WAT)" disabled readOnly hint="All event times use WAT for now." />
      <TextAreaField label="Address" rows={3} value={v.address} onChange={set("address")} disabled={!canEdit} />
      {canEdit ? (
        <Button type="submit" size="lg" loading={busy} className="self-start">
          Save changes
        </Button>
      ) : (
        <p className="text-small text-ink-muted">Only owners can change these.</p>
      )}
    </form>
  );
}

const childKind: Record<OrgUnitKind, OrgUnitKind | null> = { district: "zone", zone: "church", church: null };

function Node({ unit, all, depth, canEdit, run }: { unit: OrgUnit; all: OrgUnit[]; depth: number; canEdit: boolean; run: (task: () => ReturnType<typeof call>, ok: string) => Promise<boolean> }) {
  const kids = all.filter((u) => u.parentId === unit.id);
  const next = childKind[unit.kind];
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState(unit.name);
  const [newName, setNewName] = useState("");
  const noun = unit.kind;
  const sub = unit.kind === "church" ? `${unit.people.toLocaleString("en-NG")} people` : `${kids.length} ${childKind[unit.kind]}${kids.length === 1 ? "" : "s"}`;

  return (
    <li className="flex flex-col">
      <div className="flex min-h-12 flex-wrap items-center gap-2 border-t border-line py-1.5" style={{ paddingLeft: `${depth * 20}px` }}>
        {kids.length ? <ChevronRight size={16} aria-hidden="true" className="shrink-0 rotate-90 text-ink-muted" /> : <span className="w-4 shrink-0" />}
        {renaming ? (
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run(() => call(`organisation/units/${unit.id}`, "PATCH", { name }), `Renamed to ${name}. Past registrations keep their place.`)) setRenaming(false);
            }}
          >
            <input aria-label={`Rename ${unit.name}`} value={name} onChange={(e) => setName(e.target.value)} autoFocus className="box-border min-h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-field px-3" />
            <Button type="submit" size="md">
              Save
            </Button>
            <Button variant="text" onClick={() => setRenaming(false)}>
              Cancel
            </Button>
          </form>
        ) : (
          <>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{unit.name}</span> <span className="text-small text-ink-muted">{unit.kind} · {sub}</span>
            </span>
            {canEdit ? (
              <span className="flex items-center">
                {next ? (
                  <Button variant="text" aria-label={`Add a ${next} to ${unit.name}`} icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding((v) => !v)}>
                    Add {next}
                  </Button>
                ) : null}
                <Button variant="text" aria-label={`Rename ${unit.name}`} icon={<Pencil size={16} aria-hidden="true" />} onClick={() => setRenaming(true)}>
                  <span className="sr-only">Rename</span>
                </Button>
                <Button variant="text" aria-label={`Delete ${unit.name}`} icon={<Trash2 size={16} aria-hidden="true" />} disabled={kids.length > 0} onClick={() => run(() => call(`organisation/units/${unit.id}`, "DELETE"), `${unit.name} was removed.`)}>
                  <span className="sr-only">Delete</span>
                </Button>
              </span>
            ) : null}
          </>
        )}
      </div>
      {adding && next ? (
        <form
          className="flex items-center gap-2 border-t border-line py-1.5"
          style={{ paddingLeft: `${(depth + 1) * 20 + 20}px` }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => call("organisation/units", "POST", { kind: next, name: newName, parentId: unit.id }), `${newName} was added.`)) {
              setNewName("");
              setAdding(false);
            }
          }}
        >
          <input aria-label={`New ${next} name`} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={`${next[0]!.toUpperCase()}${next.slice(1)} name`} autoFocus className="box-border min-h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-field px-3" />
          <Button type="submit">Add {noun === "district" ? "zone" : "church"}</Button>
          <Button variant="text" onClick={() => setAdding(false)}>
            Cancel
          </Button>
        </form>
      ) : null}
      {kids.length ? (
        <ul className="m-0 list-none p-0">
          {kids.map((k) => (
            <Node key={k.id} unit={k} all={all} depth={depth + 1} canEdit={canEdit} run={run} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** The district > zone > church list people pick from when they register. */
export function HierarchyManager({ units, canEdit }: { units: OrgUnit[]; canEdit: boolean }) {
  const router = useRouter();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [name, setName] = useState("");
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => ReturnType<typeof call>, ok: string) {
    const r = await task();
    if (r.ok) {
      setNotice({ tone: "success", text: ok });
      router.refresh();
      return true;
    }
    setNotice({ tone: "error", text: r.message });
    return false;
  }

  async function runImport() {
    // One church per line: district, zone, church. A first line that says "district" is treated as a header.
    const rows = csv
      .split(/\r?\n/)
      .map((l) => l.split(/[,\t;]/).map((c) => c.trim()))
      .filter((c) => c.some(Boolean))
      .filter((c, i) => !(i === 0 && /^district$/i.test(c[0] ?? "")))
      .map((c) => (c.length >= 3 ? { district: c[0]!, zone: c[1]!, church: c[2]! } : c.length === 2 ? { district: "", zone: c[0]!, church: c[1]! } : { district: "", zone: "", church: c[0]! }))
      .filter((r) => r.church);
    setBusy(true);
    const r = await call("organisation/units/import", "POST", { rows });
    setBusy(false);
    if (r.ok) {
      setNotice({ tone: "success", text: `Imported. ${r.json?.added ?? 0} new ${(r.json?.added ?? 0) === 1 ? "entry" : "entries"} added.` });
      setCsv("");
      setImporting(false);
      router.refresh();
    } else setNotice({ tone: "error", text: r.message });
  }

  const roots = units.filter((u) => !u.parentId);
  const churches = units.filter((u) => u.kind === "church").length;
  const zones = units.filter((u) => u.kind === "zone").length;

  return (
    <div className="flex flex-col gap-4">
      {notice ? <Alert tone={notice.tone} title={notice.text} /> : null}
      {canEdit ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding((v) => !v)}>
            Add district
          </Button>
          <Button variant="secondary" icon={<Upload size={16} aria-hidden="true" />} onClick={() => setImporting((v) => !v)}>
            Import from CSV
          </Button>
        </div>
      ) : null}
      {adding ? (
        <form
          className="flex max-w-[480px] items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => call("organisation/units", "POST", { kind: "district", name, parentId: null }), `${name} was added.`)) {
              setName("");
              setAdding(false);
            }
          }}
        >
          <input aria-label="District name" value={name} onChange={(e) => setName(e.target.value)} placeholder="District name" autoFocus className="box-border min-h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-field px-3" />
          <Button type="submit">Add</Button>
        </form>
      ) : null}
      {importing ? (
        <div className="flex max-w-[640px] flex-col gap-2 rounded-md border border-line bg-card p-4">
          <label htmlFor="csv" className="text-small font-semibold">
            Paste your list, or choose a CSV file
          </label>
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            aria-label="Choose a CSV file"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setCsv(await file.text());
            }}
            className="text-small"
          />
          <textarea
            id="csv"
            rows={6}
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            placeholder={"District, Zone, Church\nIkeja District, Zone 3, Grace Chapel\nIkeja District, Zone 3, Hope Assembly"}
            className="box-border w-full rounded-sm border border-line-strong bg-field px-3 py-3 text-small"
          />
          <p className="text-small text-ink-muted">One church per line: district, zone, church. Names that already exist are reused, so importing twice is safe.</p>
          <Button className="self-start" loading={busy} disabled={!csv.trim()} onClick={runImport}>
            Import
          </Button>
        </div>
      ) : null}

      {units.length === 0 ? (
        <p className="text-ink-muted">No churches yet. Add a district, or import your list. Until then, people type their church when they register.</p>
      ) : (
        <>
          <p className="text-small font-semibold tracking-[0.04em] text-ink-muted uppercase">
            District › Zone › Church · {churches} {churches === 1 ? "church" : "churches"} in {zones} {zones === 1 ? "zone" : "zones"}
          </p>
          <ul className="m-0 list-none border-b border-line p-0">
            {roots.map((u) => (
              <Node key={u.id} unit={u} all={units} depth={0} canEdit={canEdit} run={run} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
