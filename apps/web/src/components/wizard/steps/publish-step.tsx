"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EventDto, PublishProblem } from "@everyevent/shared";
import { publishProblems } from "@everyevent/shared";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatWhen, priceRange } from "@/lib/format";
import { useWizard } from "../wizard-context";

function Row({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-line py-3 first:border-t-0">
      <div className="min-w-0">
        <div className="text-small text-ink-muted">{label}</div>
        <div className="font-semibold break-words">{value}</div>
      </div>
      <Link href={href} className="flex min-h-11 shrink-0 items-center text-small font-semibold">
        Edit
      </Link>
    </div>
  );
}

const publicUrl = (e: EventDto) => `${typeof window === "undefined" ? "" : window.location.origin}/e/${e.orgSlug}/${e.slug}`;

export function PublishStep() {
  const router = useRouter();
  const { event, save, setEvent } = useWizard();
  const [visibility, setVisibility] = useState<"public" | "link">(event?.visibility ?? "public");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!event) return null;

  const problems = publishProblems(event);
  const edit = (step: PublishProblem["step"]) => `/events/${event.id}/edit/${step}`;
  const blocked = event.status !== "draft";

  async function publish() {
    if (!event) return;
    setBusy(true);
    setError(null);
    const saved = await save({ visibility });
    if (!saved.ok) {
      setBusy(false);
      return setError(saved.message);
    }
    const response = await fetch(`/api/events/${event.id}/publish`, { method: "POST" });
    const body = (await response.json().catch(() => null)) as (EventDto & { message?: string }) | null;
    if (!response.ok || !body) {
      setBusy(false);
      return setError(body?.message ?? "We could not publish. Try again.");
    }
    setEvent(body);
    router.push(`/events/${event.id}?published=1`);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex max-w-[560px] flex-1 flex-col gap-6">
        <h1 className="text-h1">Ready to publish?</h1>
        {error ? <Alert tone="error" title={error} /> : null}

        {problems.length > 0 ? (
          <Alert tone="warning" title={`${problems.length === 1 ? "One thing needs" : `${problems.length} things need`} your attention`}>
            <ul className="m-0 mt-1 list-none p-0">
              {problems.map((p) => (
                <li key={p.message}>
                  {p.message}{" "}
                  <Link href={edit(p.step)} className="font-semibold">
                    Fix it
                  </Link>
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        <section aria-labelledby="check" className="flex flex-col">
          <h2 id="check" className="mb-1 font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Check before you publish
          </h2>
          <Row label="Details" value={[event.title || "No title yet", event.category, event.hostedBy && `hosted by ${event.hostedBy}`].filter(Boolean).join(" · ")} href={edit("details")} />
          <Row
            label="Date and place"
            value={event.startsAt ? `${formatWhen(event.startsAt)} · ${event.online ? "Online" : event.venue || "No venue yet"}` : "No date yet"}
            href={edit("date")}
          />
          <Row
            label="Registration"
            value={[
              event.capacity ? `${event.capacity} spaces` : "No spaces set",
              event.type === "paid" ? priceRange("paid", event.ticketTypes.map((t) => t.priceKobo)) : "free",
              event.groupRegistration ? "group registration on" : "no groups",
              event.requireLogin ? "login required" : "no login",
            ].join(" · ")}
            href={edit("registration")}
          />
          <Row label="Branding" value={event.branding.mode === "custom" ? `Custom colours, ${event.branding.headingFont} headings` : "EveryEvent default"} href={edit("details")} />
          <Row label="Form" value={`4 standard questions, ${event.formQuestions.length} of your own`} href={edit("form")} />
        </section>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-2 text-small font-semibold">Who can find it?</legend>
          {(
            [
              { v: "public", label: "Public", text: "Shown on your church page and searchable." },
              { v: "link", label: "Link only", text: "Only people with the link can see it." },
            ] as const
          ).map((o) => (
            <label key={o.v} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-md border bg-card p-3", visibility === o.v ? "border-2 border-teal p-[11px]" : "border-line-strong")}>
              <input type="radio" name="vis" checked={visibility === o.v} onChange={() => setVisibility(o.v)} className="mt-1 size-5 accent-teal" />
              <span>
                <span className="block font-semibold">{o.label}</span>
                <span className="block text-small text-ink-muted">{o.text}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <section aria-labelledby="share" className="flex flex-col gap-2">
          <h2 id="share" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Share kit
          </h2>
          <p className="text-small text-ink-muted">Ready once you publish.</p>
          <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-card p-3">
            <span className="min-w-0 truncate text-small" title="Event link">
              {publicUrl(event) || `/e/${event.orgSlug}/${event.slug}`}
            </span>
            <Button
              variant="secondary"
              icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              onClick={async () => {
                await navigator.clipboard?.writeText(publicUrl(event)).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </section>
      </div>

      <div className="flex max-w-[560px] items-center justify-between border-t border-line pt-4">
        <ButtonLink href={edit("tickets")} variant="secondary">
          Back
        </ButtonLink>
        {blocked ? (
          <ButtonLink href={`/events/${event.id}`} size="lg">
            Go to the event
          </ButtonLink>
        ) : (
          <Button size="lg" loading={busy} disabled={problems.length > 0} onClick={publish} icon={problems.length ? <TriangleAlert size={18} aria-hidden="true" /> : undefined} className="min-w-[160px]">
            Publish event
          </Button>
        )}
      </div>
    </div>
  );
}
