"use client";

import { Mail, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PERMISSION_TABLE, ROLES, ROLE_LABELS, ROLE_SUMMARY, can, type TeamMember } from "@everyevent/shared";
import { Alert, Button, Pill, SelectField, TextField } from "@/components/ui";
import { cn } from "@/lib/cn";

type EventChoice = { id: string; title: string };
type Role = (typeof ROLES)[number];

async function call(path: string, method: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (response?.ok) return { ok: true as const };
  const json = (await response?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
  return { ok: false as const, message: json?.message ?? "We could not do that. Try again.", fieldErrors: json?.fieldErrors ?? {} };
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

export function TeamScreen({ members, events, canManage }: { members: TeamMember[]; events: EventChoice[]; canManage: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Exclude<Role, "owner">>("checkin");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [error, setError] = useState<string | undefined>();

  async function run(key: string, task: () => ReturnType<typeof call>, success: string) {
    setBusy(key);
    setNotice(null);
    const result = await task();
    setBusy(null);
    if (result.ok) {
      setNotice({ tone: "success", text: success });
      router.refresh();
    } else setNotice({ tone: "error", text: result.message });
    return result;
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    const result = await run("invite", () => call("team/invites", "POST", { email, role, eventIds: role === "checkin" ? picked : [] }), `Invite sent to ${email}.`);
    if (result.ok) {
      setEmail("");
      setPicked([]);
    } else setError(result.fieldErrors.email ?? result.message);
  }

  return (
    <>
      {notice ? <Alert tone={notice.tone} title={notice.text} /> : null}

      <ul className="m-0 list-none rounded-md border border-line bg-card p-0">
        {members.map((m) => (
          <li key={m.userId} className="flex flex-col gap-3 border-t border-line p-4 first:border-t-0 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-soft text-small font-semibold text-teal">
                {m.status === "invited" ? <Mail size={18} /> : initials(m.name)}
              </span>
              <div className="min-w-0">
                <div className="truncate font-semibold">
                  {m.status === "invited" ? m.email : m.name}
                  {m.isYou ? <span className="font-normal text-ink-muted"> (you)</span> : null}
                </div>
                {m.status === "accepted" ? <div className="truncate text-small text-ink-muted">{m.email}</div> : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {canManage && m.status === "accepted" && !m.isYou ? (
                <label className="flex items-center gap-2 text-small">
                  <span className="sr-only">Role for {m.name}</span>
                  <select
                    value={m.role}
                    disabled={busy === m.userId}
                    onChange={(e) => run(m.userId, () => call(`team/members/${m.userId}`, "PATCH", { role: e.target.value }), `${m.name} is now ${ROLE_LABELS[e.target.value as Role]}.`)}
                    className="min-h-11 rounded-sm border border-line-strong bg-field px-3"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <Pill tone="neutral">{ROLE_LABELS[m.role]}</Pill>
              )}
              <Pill tone={m.status === "accepted" ? "success" : "warning"}>{m.status === "accepted" ? "Accepted" : "Invited"}</Pill>
              {canManage && !m.isYou ? (
                <Button
                  variant="text"
                  aria-label={m.status === "invited" ? `Cancel invite for ${m.email}` : `Remove ${m.name}`}
                  loading={busy === `rm-${m.userId}`}
                  icon={<Trash2 size={16} aria-hidden="true" />}
                  onClick={() => run(`rm-${m.userId}`, () => (m.status === "invited" ? call(`team/invites/${m.inviteId}`, "DELETE") : call(`team/members/${m.userId}`, "DELETE")), m.status === "invited" ? "Invite cancelled." : `${m.name} was removed.`)}
                >
                  {m.status === "invited" ? "Cancel invite" : "Remove"}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <section aria-labelledby="roles" className="flex flex-col gap-3">
        <h2 id="roles" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          What each role can do
        </h2>
        <div className="overflow-x-auto rounded-md border border-line bg-card">
          <table className="w-full min-w-[560px] border-collapse text-small">
            <thead>
              <tr className="bg-surface-200 text-left">
                <th className="px-4 py-2.5 font-semibold">What they can do</th>
                {ROLES.map((r) => (
                  <th key={r} className="px-3 py-2.5 text-center font-semibold">
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_TABLE.map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <td className="px-4 py-2.5">{row.label}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2.5 text-center">
                      {can(r, row.permission) ? <span aria-label="Yes">✓</span> : <span aria-label="No" className="text-ink-muted">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-small text-ink-muted">Screens a person cannot use are hidden from them, not greyed out.</p>
      </section>

      {canManage ? (
        <section aria-labelledby="invite" className="flex max-w-[560px] flex-col gap-4">
          <h2 id="invite" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Invite someone
          </h2>
          <form noValidate onSubmit={invite} className="flex flex-col gap-4">
            <TextField label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} hint="They get an email with an accept button." error={error} />
            <SelectField label="Role" value={role} onChange={(e) => setRole(e.target.value as typeof role)} hint={ROLE_SUMMARY[role]}>
              {ROLES.filter((r) => r !== "owner").map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </SelectField>
            {role === "checkin" && events.length > 0 ? (
              <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
                <legend className="mb-1 text-small font-semibold">Events (check-in only)</legend>
                <p className="text-small text-ink-muted">Pick the events they scan at. Pick none for all events.</p>
                {events.map((ev) => (
                  <label key={ev.id} className={cn("flex min-h-11 cursor-pointer items-center gap-3")}>
                    <input
                      type="checkbox"
                      checked={picked.includes(ev.id)}
                      onChange={(e) => setPicked((p) => (e.target.checked ? [...p, ev.id] : p.filter((x) => x !== ev.id)))}
                      className="size-5 accent-teal"
                    />
                    {ev.title}
                  </label>
                ))}
              </fieldset>
            ) : null}
            <Button type="submit" size="lg" loading={busy === "invite"} className="self-start">
              Send invite
            </Button>
          </form>
        </section>
      ) : null}
    </>
  );
}
