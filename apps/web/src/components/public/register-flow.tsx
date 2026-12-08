"use client";

import { Check, CalendarPlus, Copy, Info, Plus, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { couponDiscounts, type CouponCheckResult, type PublicChurch, type PublicEventDto, type RegisterResult } from "@everyevent/shared";
import { Alert, Button, ButtonLink, SelectField, TextField, Toggle } from "@/components/ui";
import { cn } from "@/lib/cn";
import { downloadCalendarFile, shareLink } from "@/lib/calendar";
import { formatDay, formatTime, naira } from "@/lib/format";
import { EventFacts } from "./event-facts";

type Member = { key: string; name: string; email: string; ticketTypeId: string };

type Outcome =
  | { kind: "done"; result: RegisterResult }
  | { kind: "already"; ticketCode: string; name: string }
  | { kind: "full"; message: string }
  | null;

const key = () => Math.random().toString(36).slice(2, 8);

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-t border-line py-2 first:border-t-0">
      <div className="min-w-0">
        <div className="text-small text-ink-muted">{label}</div>
        <div className="font-semibold break-words tabular-nums">{value}</div>
      </div>
      <Button
        variant="text"
        aria-label={`Copy ${label}`}
        icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        onClick={async () => {
          await navigator.clipboard?.writeText(value).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

function Confirmation({ event, result, leaderName }: { event: PublicEventDto; result: RegisterResult; leaderName: string }) {
  const [paid, setPaid] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/e/${event.orgSlug}/${event.slug}`;
  const first = result.tickets[0]!;

  if (result.status === "pending_transfer") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">{paid ? "Thank you, we have your note" : "Pay by bank transfer"}</h1>
          <p className="text-ink-muted">
            {paid
              ? `Your ticket${result.tickets.length > 1 ? "s are" : " is"} issued once ${event.hostedBy || event.orgName} confirms the transfer. We will email you.`
              : `Send ${naira(result.amountKobo)} to ${event.hostedBy || event.orgName} for ${event.title}.`}
          </p>
        </div>
        {result.bank ? (
          <div className="flex flex-col rounded-md border border-line bg-card px-4 py-1">
            <CopyRow label="Bank" value={result.bank.bankName} />
            <CopyRow label="Account name" value={result.bank.accountName} />
            <CopyRow label="Account number" value={result.bank.accountNumber} />
            <CopyRow label="Amount" value={naira(result.amountKobo)} />
            {result.reference ? <CopyRow label="Your reference" value={result.reference} /> : null}
          </div>
        ) : null}
        <Alert tone="info" title="Put the reference in the transfer note">
          It is how the church finds your payment. We emailed you these details too.
        </Alert>
        {paid ? (
          <Alert tone="success" title="We will let you know">
            The church will confirm your payment. You can close this page.
          </Alert>
        ) : (
          <Button size="xl" fullWidth onClick={() => setPaid(true)}>
            I have paid
          </Button>
        )}
        <Link href={`/t/${first.code}`} className="flex min-h-11 items-center justify-center font-semibold">
          See my ticket status
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">You&apos;re in!</h1>
        <p className="text-ink-muted">
          {result.tickets.length > 1
            ? `${leaderName}, ${result.tickets.length} people are registered for ${event.title}. We sent the tickets to your email.`
            : `You're registered for ${event.title}. We sent a copy of your ticket to your email.`}
        </p>
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-line bg-card p-4">
        <div className="font-display text-h2">{event.title}</div>
        {event.startsAt ? (
          <div className="text-small text-ink-muted">
            {formatDay(event.startsAt)}, {formatTime(event.startsAt)} WAT
          </div>
        ) : null}
        <div className="text-small text-ink-muted">{event.online ? "Online" : [event.venue, event.address].filter(Boolean).join(", ")}</div>
        <ul className="m-0 mt-1 list-none p-0">
          {result.tickets.map((t) => (
            <li key={t.code} className="flex items-center justify-between gap-3 border-t border-line py-2 text-small">
              <span className="min-w-0">
                <span className="block font-semibold">{t.name}</span>
                <span className="block tracking-[0.04em] text-ink-muted tabular-nums">{t.code}</span>
              </span>
              <Link href={`/t/${t.code}`} className="shrink-0 font-semibold">
                View ticket
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <ButtonLink href={`/t/${first.code}`} size="xl" fullWidth>
          View my ticket
        </ButtonLink>
        <div className="grid grid-cols-2 gap-3">
          {event.startsAt ? (
            <Button
              variant="secondary"
              icon={<CalendarPlus size={18} aria-hidden="true" />}
              onClick={() => downloadCalendarFile({ title: event.title, startsAt: event.startsAt!, endsAt: event.endsAt, venue: event.venue, address: event.address, url })}
            >
              Add to calendar
            </Button>
          ) : null}
          <Button
            variant="secondary"
            icon={<Share2 size={18} aria-hidden="true" />}
            onClick={async () => setNote((await shareLink(event.title, url)) === "copied" ? "Link copied" : null)}
          >
            Share event
          </Button>
        </div>
        {note ? <p role="status" className="text-center text-small text-ink-muted">{note}</p> : null}
      </div>
    </div>
  );
}

/** One form for one person or a whole group. Everything the server decides (full, already registered) comes back as a screen of its own. */
export function RegisterFlow({ event, startAsGroup }: { event: PublicEventDto; startAsGroup: boolean }) {
  const base = `/e/${event.orgSlug}/${event.slug}`;
  const paid = event.type === "paid";
  const firstTicket = event.ticketTypes.find((t) => !t.soldOut)?.id ?? "";

  const [fields, setFields] = useState({ name: "", email: "", phone: "", church: "", zone: "", district: "" });
  const [churchId, setChurchId] = useState<string | undefined>();
  const label = (c: PublicChurch) => [c.name, [c.zone, c.district].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
  const hasList = event.churches.length > 0;
  const [ticketTypeId, setTicketTypeId] = useState(firstTicket);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [group, setGroup] = useState(startAsGroup && event.groupRegistration);
  const [members, setMembers] = useState<Member[]>([]);
  const [pasted, setPasted] = useState("");
  const [couponText, setCouponText] = useState("");
  const [coupon, setCoupon] = useState<CouponCheckResult | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [sendTo, setSendTo] = useState<"me" | "each">("me");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const people = 1 + (group ? members.length : 0);
  const priceOf = (id: string) => event.ticketTypes.find((t) => t.id === id)?.priceKobo ?? 0;
  const prices = paid ? [priceOf(ticketTypeId), ...(group ? members.map((m) => priceOf(m.ticketTypeId)) : [])] : [];
  const gross = prices.reduce((n, p) => n + p, 0);
  const saved = coupon ? couponDiscounts(coupon, prices).reduce((n, d) => n + d, 0) : 0;
  const total = gross - saved;

  async function applyCoupon() {
    if (!couponText.trim()) return;
    setCouponBusy(true);
    setCouponError(null);
    const r = await fetch(`/api/public/events/${event.orgSlug}/${event.slug}/coupon`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: couponText }) }).catch(() => null);
    const body = (await r?.json().catch(() => null)) as (CouponCheckResult & { message?: string }) | null;
    setCouponBusy(false);
    if (r?.ok && body) setCoupon(body);
    else setCouponError(body?.message ?? "We could not check that code. Try again.");
  }
  const set = (name: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement>) => setFields((f) => ({ ...f, [name]: e.target.value }));
  const err = (name: string) => errors[name] ?? errors[`leader.${name}`];

  function addPasted() {
    const added = pasted
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, email] = line.split(/[,;\t]/).map((p) => p.trim());
        return { key: key(), name: name ?? "", email: email ?? "", ticketTypeId: firstTicket };
      })
      .filter((m) => m.name);
    setMembers((m) => [...m, ...added].slice(0, 199));
    setPasted("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      const response = await fetch(`/api/public/events/${event.orgSlug}/${event.slug}/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          leader: { ...fields, churchId, ticketTypeId: paid ? ticketTypeId : undefined, answers },
          members: group ? members.filter((m) => m.name.trim()).map((m) => ({ name: m.name, email: m.email || undefined, ticketTypeId: paid ? m.ticketTypeId : undefined })) : [],
          sendTo: group && members.length ? sendTo : "me",
          coupon: paid ? coupon?.code : undefined,
        }),
      });
      const body = (await response.json().catch(() => null)) as (RegisterResult & { message?: string; fieldErrors?: Record<string, string>; code?: string; ticketCode?: string; name?: string; spacesLeft?: number }) | null;
      if (response.ok && body) {
        setOutcome({ kind: "done", result: body });
        window.scrollTo({ top: 0 });
        return;
      }
      if (body?.code === "already" && body.ticketCode) return setOutcome({ kind: "already", ticketCode: body.ticketCode, name: body.name ?? fields.name });
      if (body?.code === "full" && (body.spacesLeft === 0 || people === 1)) return setOutcome({ kind: "full", message: body.message ?? "This event just filled up." });
      setErrors(body?.fieldErrors ?? {});
      setFormError(body?.message ?? "We could not register you. Try again.");
    } catch {
      setFormError("We could not reach the server. Check your connection. What you typed is still here.");
    } finally {
      setBusy(false);
    }
  }

  if (outcome?.kind === "done") return <Confirmation event={event} result={outcome.result} leaderName={fields.name.split(/\s+/)[0] ?? ""} />;

  if (outcome?.kind === "already") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">You&apos;re already registered</h1>
          <p className="text-ink-muted">
            {outcome.name.split(/\s+/)[0]}, we found a ticket for {event.title} with {fields.email}. We won&apos;t make a second one.
          </p>
        </div>
        <ButtonLink href={`/t/${outcome.ticketCode}`} size="xl" fullWidth>
          Show my ticket
        </ButtonLink>
        <Button variant="secondary" size="lg" fullWidth onClick={() => setOutcome(null)}>
          Register someone else
        </Button>
      </div>
    );
  }

  if (outcome?.kind === "full") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">This event just filled up</h1>
          <p className="text-ink-muted">{outcome.message} You have not been charged.</p>
        </div>
        <Alert tone="info" title="What you can do">
          Ask {event.hostedBy || event.orgName} if more spaces will open. If you already registered earlier, find your ticket instead.
        </Alert>
        <ButtonLink href={base} variant="secondary" size="lg" fullWidth>
          Back to the event
        </ButtonLink>
        <ButtonLink href="/find-my-ticket" variant="text" fullWidth>
          Find my ticket
        </ButtonLink>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6 pb-40">
      <div className="flex flex-col gap-1">
        <h1 className="text-h2 md:text-h1">{group ? "Register a group" : `Register for ${event.title}`}</h1>
        <p className="text-small text-ink-muted">
          {event.startsAt ? `${formatDay(event.startsAt)}, ${formatTime(event.startsAt)} WAT` : ""}
          {event.venue ? ` · ${event.venue}` : ""}
        </p>
      </div>
      {formError ? <Alert tone="error" title={formError} /> : null}

      {paid ? (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 text-small font-semibold">{group ? "Your ticket" : "Ticket type"}</legend>
          {event.ticketTypes.map((t) => (
            <label
              key={t.id}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-md border px-4 py-2",
                t.soldOut && "cursor-not-allowed opacity-50",
                ticketTypeId === t.id ? "border-2 border-teal bg-teal-soft px-[15px]" : "border-line-strong",
              )}
            >
              <input type="radio" name="tt" disabled={t.soldOut} checked={ticketTypeId === t.id} onChange={() => setTicketTypeId(t.id)} className="size-5 accent-teal" />
              <span className="flex-1 font-semibold">
                {t.name}
                {t.soldOut ? <span className="ml-2 text-small font-normal">Sold out</span> : null}
              </span>
              <span className="text-[18px] leading-6 font-semibold tabular-nums">{naira(t.priceKobo)}</span>
            </label>
          ))}
          {err("ticketTypeId") ? <span className="text-small text-error">{err("ticketTypeId")}</span> : null}
        </fieldset>
      ) : null}

      <div className="flex flex-col gap-4">
        <TextField label="Full name" autoComplete="name" value={fields.name} onChange={set("name")} error={err("name")} />
        <TextField label="Email" type="email" autoComplete="email" value={fields.email} onChange={set("email")} error={err("email")} />
        <TextField label="Phone" type="tel" autoComplete="tel" value={fields.phone} onChange={set("phone")} error={err("phone")} hint="0803… or +234803… both work" />
        {hasList ? (
          <>
            <TextField
              label="Church"
              value={fields.church}
              list="church-options"
              autoComplete="off"
              hint="Start typing, then pick your church from the list."
              error={err("church")}
              onChange={(e) => {
                const value = e.target.value;
                const match = event.churches.find((c) => label(c) === value);
                if (match) {
                  setChurchId(match.id);
                  setFields((f) => ({ ...f, church: label(match), zone: match.zone, district: match.district }));
                } else {
                  setChurchId(undefined);
                  setFields((f) => ({ ...f, church: value }));
                }
              }}
            />
            <datalist id="church-options">
              {event.churches.map((c) => (
                <option key={c.id} value={label(c)} />
              ))}
            </datalist>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Zone" value={fields.zone} onChange={set("zone")} disabled={Boolean(churchId)} placeholder={churchId ? "" : "Fills in when you pick your church"} />
              <TextField label="District" value={fields.district} onChange={set("district")} disabled={Boolean(churchId)} placeholder={churchId ? "" : "Fills in when you pick your church"} />
            </div>
          </>
        ) : (
          <>
            <TextField label="Church" value={fields.church} onChange={set("church")} error={err("church")} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Zone" value={fields.zone} onChange={set("zone")} />
              <TextField label="District" value={fields.district} onChange={set("district")} />
            </div>
          </>
        )}
        {event.formQuestions.map((q) =>
          q.kind === "short" ? (
            <TextField
              key={q.id}
              label={`${q.label}${q.required ? "" : " (optional)"}`}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              error={errors[`answers.${q.id}`]}
            />
          ) : (
            <SelectField
              key={q.id}
              label={`${q.label}${q.required ? "" : " (optional)"}`}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              error={errors[`answers.${q.id}`]}
            >
              <option value="">Choose one</option>
              {(q.kind === "yesno" ? ["Yes", "No"] : q.options).map((o) => (
                <option key={o}>{o}</option>
              ))}
            </SelectField>
          ),
        )}
      </div>

      {event.groupRegistration ? (
        <section aria-labelledby="group" className="flex flex-col gap-3 border-t border-line pt-6">
          <Toggle label="I'm registering a group" description="Everyone still gets their own ticket. Up to 200 people." checked={group} onChange={setGroup} />
          {group ? (
            <div className="flex flex-col gap-3">
              <h2 id="group" className="font-sans text-[18px] leading-6 font-semibold tracking-normal">
                People in your group
              </h2>
              {members.map((m, i) => (
                <div key={m.key} className="flex flex-col gap-3 rounded-md border border-line bg-card p-3">
                  <TextField label={`Person ${i + 1}, name`} value={m.name} onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, name: e.target.value } : x)))} />
                  <TextField label="Email (optional)" type="email" value={m.email} onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, email: e.target.value } : x)))} />
                  {paid ? (
                    <SelectField label="Ticket" value={m.ticketTypeId} onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, ticketTypeId: e.target.value } : x)))}>
                      {event.ticketTypes.filter((t) => !t.soldOut).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} · {naira(t.priceKobo)}
                        </option>
                      ))}
                    </SelectField>
                  ) : null}
                  <Button variant="text" className="self-start" icon={<Trash2 size={16} aria-hidden="true" />} onClick={() => setMembers((ms) => ms.filter((x) => x.key !== m.key))}>
                    Remove
                  </Button>
                </div>
              ))}
              <Button variant="secondary" className="self-start" icon={<Plus size={18} aria-hidden="true" />} onClick={() => setMembers((ms) => [...ms, { key: key(), name: "", email: "", ticketTypeId: firstTicket }])}>
                Add a person
              </Button>
              <div className="flex flex-col gap-2">
                <label htmlFor="paste" className="text-small font-semibold">
                  Paste a list
                </label>
                <textarea
                  id="paste"
                  rows={3}
                  value={pasted}
                  onChange={(e) => setPasted(e.target.value)}
                  placeholder={"Ife Bello, ife@example.com\nBola Bello"}
                  className="box-border w-full rounded-sm border border-line-strong bg-field px-3 py-3 text-body"
                />
                <span className="text-small text-ink-muted">One person per line: name, email. The email is optional.</span>
                <Button variant="secondary" className="self-start" disabled={!pasted.trim()} onClick={addPasted}>
                  Add these people
                </Button>
              </div>
              {members.length > 0 ? (
                <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                  <legend className="mb-1 text-small font-semibold">Send the tickets to</legend>
                  {(
                    [
                      { v: "me", label: "Me" },
                      { v: "each", label: "Each person (needs everyone's email)" },
                    ] as const
                  ).map((o) => (
                    <label key={o.v} className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input type="radio" name="sendto" checked={sendTo === o.v} onChange={() => setSendTo(o.v)} className="size-5 accent-teal" />
                      {o.label}
                    </label>
                  ))}
                  {errors.sendTo ? <span className="text-small text-error">{errors.sendTo}</span> : null}
                </fieldset>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {paid && event.acceptCoupons ? (
        <section aria-labelledby="coupon" className="flex flex-col gap-2">
          <h2 id="coupon" className="font-sans text-h3">
            Discount code
          </h2>
          {coupon ? (
            <p className="flex items-center justify-between gap-3 rounded-md bg-checked-in-soft px-4 py-3 text-checked-in">
              <span>
                <strong>{coupon.code}</strong> applied. You save {naira(saved)}.
              </span>
              <Button variant="text" onClick={() => { setCoupon(null); setCouponText(""); }}>
                Remove
              </Button>
            </p>
          ) : (
            <div className="flex items-start gap-2">
              <TextField label="Have a code?" className="flex-1" value={couponText} onChange={(e) => setCouponText(e.target.value.toUpperCase())} error={couponError ?? errors.coupon} autoComplete="off" />
              <Button variant="secondary" size="lg" className="mt-[26px]" loading={couponBusy} disabled={!couponText.trim()} onClick={applyCoupon}>
                Apply
              </Button>
            </div>
          )}
        </section>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t border-line bg-surface-100 px-page pt-3 pb-5">
        {paid ? (
          <div className="flex items-baseline justify-between">
            <span className="text-small text-ink-muted">
              Total · {people} {people === 1 ? "ticket" : "tickets"}
            </span>
            <span className="text-[18px] leading-6 font-semibold tabular-nums">
              {saved > 0 ? <s className="mr-2 text-small font-normal text-ink-muted">{naira(gross)}</s> : null}
              {naira(total)}
            </span>
          </div>
        ) : null}
        <Button type="submit" size="xl" fullWidth loading={busy}>
          {paid ? (total > 0 ? `Register · ${naira(total)}` : "Register · Free") : people > 1 ? `Register ${people} people` : "Register"}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-small text-ink-muted">
          <Info size={14} aria-hidden="true" />
          {paid ? "You will get the bank details on the next screen." : "Your ticket is emailed to you straight away."}
        </p>
        <Link href={base} className="sr-only focus:not-sr-only">
          Back to the event
        </Link>
      </div>

      <EventFactsHidden event={event} />
    </form>
  );
}

/** Keeps the facts available to screen readers without crowding the form. */
function EventFactsHidden({ event }: { event: PublicEventDto }) {
  return (
    <div className="sr-only">
      <EventFacts event={event} />
    </div>
  );
}
