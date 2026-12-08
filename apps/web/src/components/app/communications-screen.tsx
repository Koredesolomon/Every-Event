"use client";

import { Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AUDIENCES, AUDIENCE_LABELS, watToIso, type Audience, type CommunicationsDto } from "@everyevent/shared";
import { Alert, Button, Pill, SelectField, TextAreaField, TextField, Toggle } from "@/components/ui";
import { formatWhen } from "@/lib/format";

type Brand = { main: string; on: string; accent: string; host: string; title: string };

const templates = [
  { key: "custom", label: "Write my own", subject: "", body: "" },
  { key: "bring", label: "What to bring", subject: "{title}: what to bring", body: "Hello! {title} is coming up. Please bring your ticket on your phone, a bottle of water and a light jacket. The gates open early, so there is time to find a seat. We cannot wait to see you." },
  { key: "change", label: "Time or place changed", subject: "Update: details for {title} have changed", body: "Please note that the details for {title} have changed:\n\nNew time: \nNew place: \n\nYour ticket still works. If you cannot make it, please reply and let us know." },
];

async function call(path: string, method: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (response?.ok) return { ok: true as const };
  const json = (await response?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
  return { ok: false as const, message: json?.message ?? "We could not do that. Try again.", fieldErrors: json?.fieldErrors ?? {} };
}

export function CommunicationsScreen({ eventId, data, brand, paid }: { eventId: string; data: CommunicationsDto; brand: Brand; paid: boolean }) {
  const router = useRouter();
  const [audience, setAudience] = useState<Audience>("confirmed");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [later, setLater] = useState(false);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("09:00");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const count = data.audiences[audience];

  function applyTemplate(key: string) {
    const t = templates.find((x) => x.key === key)!;
    setSubject(t.subject.replaceAll("{title}", brand.title));
    setBody(t.body.replaceAll("{title}", brand.title));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const scheduleAt = later ? watToIso(day, time) : null;
    if (later && !scheduleAt) return setErrors({ scheduleAt: "Choose the day to send it." });
    setBusy("send");
    setErrors({});
    const r = await call(`events/${eventId}/messages`, "POST", { audience, subject, body, scheduleAt });
    setBusy(null);
    if (r.ok) {
      setNotice({ tone: "success", text: later ? "Scheduled. We will send it at the time you chose." : `Sent to ${count} ${count === 1 ? "person" : "people"}.` });
      setSubject("");
      setBody("");
      router.refresh();
    } else {
      setErrors(r.fieldErrors);
      setNotice({ tone: "error", text: r.message });
    }
  }

  async function reminder(key: "dayBefore" | "twoHours", on: boolean) {
    setBusy(key);
    const r = await call(`events/${eventId}/reminders`, "PATCH", { [key]: on });
    setBusy(null);
    if (r.ok) router.refresh();
    else setNotice({ tone: "error", text: r.message });
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-8">
        {notice ? <Alert tone={notice.tone} title={notice.text} /> : null}

        <section aria-labelledby="write" className="flex max-w-[640px] flex-col gap-4">
          <h2 id="write" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Write to your attendees
          </h2>
          <form noValidate onSubmit={send} className="flex flex-col gap-4">
            <SelectField label="Send to" value={audience} onChange={(e) => setAudience(e.target.value as Audience)} hint={`${count} ${count === 1 ? "person" : "people"}. Pick a smaller group to message only them.`}>
              {AUDIENCES.filter((a) => paid || a !== "pending").map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABELS[a]} ({data.audiences[a]})
                </option>
              ))}
            </SelectField>
            <SelectField label="Start from" defaultValue="custom" onChange={(e) => applyTemplate(e.target.value)}>
              {templates.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </SelectField>
            <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} error={errors.subject} maxLength={150} />
            <TextAreaField label="Message" rows={7} value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} hint="Plain text. Your church name, the event details and a link to the ticket are added for you." />
            <Toggle label="Send later" description="Pick a day and time instead of sending now." checked={later} onChange={setLater} />
            {later ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField label="Day" type="date" value={day} onChange={(e) => setDay(e.target.value)} error={errors.scheduleAt} />
                <TextField label="Time (WAT)" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            ) : null}
            <Button type="submit" size="lg" loading={busy === "send"} disabled={count === 0} className="self-start" icon={<Send size={18} aria-hidden="true" />}>
              {later ? "Schedule" : "Send now"}
            </Button>
            {!paid ? <p className="text-small text-ink-muted">Free events never mention payment.</p> : null}
          </form>
        </section>

        <section aria-labelledby="sent" className="flex flex-col gap-3">
          <h2 id="sent" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Sent so far
          </h2>
          {data.messages.length === 0 ? (
            <p className="text-small text-ink-muted">Nothing yet. Messages, reminders and notices show up here.</p>
          ) : (
            <ul className="m-0 list-none rounded-md border border-line bg-card p-0">
              {data.messages.map((m) => (
                <li key={m.id} className="flex flex-col gap-2 border-t border-line p-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{m.subject}</div>
                    <div className="text-small text-ink-muted">
                      {m.kind === "reminder" ? "Automatic reminder" : m.kind === "cancelled" ? "Cancellation notice" : (AUDIENCE_LABELS[m.audience as Audience] ?? "Everyone")} · {m.recipientCount} {m.recipientCount === 1 ? "person" : "people"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-small">
                    {m.sentAt ? (
                      <span className="text-ink-muted">{formatWhen(m.sentAt)}</span>
                    ) : (
                      <>
                        <Pill tone="warning">Scheduled {m.scheduledFor ? formatWhen(m.scheduledFor) : ""}</Pill>
                        <Button
                          variant="text"
                          aria-label={`Cancel ${m.subject}`}
                          icon={<Trash2 size={16} aria-hidden="true" />}
                          onClick={async () => {
                            const r = await call(`events/${eventId}/messages/${m.id}`, "DELETE");
                            if (r.ok) router.refresh();
                            else setNotice({ tone: "error", text: r.message });
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="reminders" className="flex max-w-[640px] flex-col gap-1">
          <h2 id="reminders" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Reminders
          </h2>
          <p className="text-small text-ink-muted">Automatic emails with the date, place and ticket link.</p>
          <div className="mt-2 border-y border-line">
            <Toggle
              label="1 day before"
              description={data.reminders.dayBefore.sentAt ? `Sent ${formatWhen(data.reminders.dayBefore.sentAt)}` : "Goes out the day before the event starts."}
              checked={data.reminders.dayBefore.on}
              disabled={busy === "dayBefore"}
              onChange={(on) => reminder("dayBefore", on)}
            />
            <div className="border-t border-line">
              <Toggle
                label="2 hours before"
                description={data.reminders.twoHours.sentAt ? `Sent ${formatWhen(data.reminders.twoHours.sentAt)}` : "Goes out two hours before the start."}
                checked={data.reminders.twoHours.on}
                disabled={busy === "twoHours"}
                onChange={(on) => reminder("twoHours", on)}
              />
            </div>
          </div>
        </section>
      </div>

      <aside aria-label="Preview" className="flex flex-col gap-2 self-start xl:sticky xl:top-6">
        <h2 className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">Preview</h2>
        <p className="text-small text-ink-muted">Uses your brand colours.</p>
        <div className="overflow-hidden rounded-md border border-line bg-card">
          <div className="border-b border-line bg-surface-100 px-4 py-2 text-small text-ink-muted">From {brand.host} via EveryEvent</div>
          <div className="flex items-center gap-3 px-4 py-3 font-semibold" style={{ background: brand.main, color: brand.on }}>
            <span className="flex size-8 items-center justify-center rounded-full bg-white text-label" style={{ color: brand.main }}>
              {brand.host.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")}
            </span>
            {brand.host}
          </div>
          <div className="h-1" style={{ background: brand.accent }} />
          <div className="flex flex-col gap-3 p-4">
            <div className="font-semibold">{subject || "Your subject"}</div>
            <p className="line-clamp-6 text-small whitespace-pre-line text-ink-muted">{body || "Your message appears here."}</p>
            <div className="flex min-h-11 items-center justify-center rounded-md text-button font-semibold" style={{ background: brand.main, color: brand.on }}>
              View my ticket
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
