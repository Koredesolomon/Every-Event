import { ChevronRight, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { PublicEventDto, RegistrationState } from "@everyevent/shared";
import { EventFacts } from "@/components/public/event-facts";
import { BrandScope, HostBand, PoweredBy } from "@/components/public/public-frame";
import { ButtonLink, Pill } from "@/components/ui";
import { brandOf } from "@/lib/brand";
import { formatWhen, naira } from "@/lib/format";
import { getPublicEvent } from "@/lib/public-api";

export async function generateMetadata(props: PageProps<"/e/[org]/[event]">): Promise<Metadata> {
  const { org, event } = await props.params;
  try {
    const e = await getPublicEvent(org, event);
    return { title: e.title, description: e.description.slice(0, 160) || `Register for ${e.title}` };
  } catch {
    return { title: "Event" };
  }
}

const stateLabel: Record<RegistrationState, string> = {
  open: "Registration open",
  "not-open": "Registration not open yet",
  closed: "Registration closed",
  paused: "Registration paused",
  full: "Sold out",
  cancelled: "Cancelled",
  ended: "Ended",
};

function Cta({ e, className }: { e: PublicEventDto; className?: string }) {
  const base = `/e/${e.orgSlug}/${e.slug}`;
  if (e.state === "open" && !e.paymentReady) {
    return (
      <div className={className}>
        <span className="flex min-h-[52px] items-center justify-center rounded-md bg-surface-200 px-5 text-button font-semibold text-ink-muted">
          Registration opens soon
        </span>
        <p className="text-center text-small text-ink-muted">The church is still setting up payment.</p>
      </div>
    );
  }
  if (e.state === "open") {
    return (
      <div className={className}>
        <ButtonLink href={`${base}/register`} size="xl" fullWidth>
          Register
        </ButtonLink>
        {e.type === "paid" ? (
          <p className="flex items-center justify-center gap-1.5 text-small text-ink-muted">
            <Lock size={14} aria-hidden="true" />
            Pay by bank transfer · {e.spacesLeft} spaces left
          </p>
        ) : null}
      </div>
    );
  }
  const reason: Record<Exclude<RegistrationState, "open">, string> = {
    "not-open": "Registration is not open yet",
    closed: "Registration has closed",
    paused: "Registration is paused",
    full: "This event is full",
    cancelled: "This event was cancelled",
    ended: "This event has ended",
  };
  return (
    <div className={className}>
      <span className="flex min-h-[52px] items-center justify-center rounded-md bg-surface-200 px-5 text-button font-semibold text-ink-muted">{reason[e.state]}</span>
    </div>
  );
}

async function EventPage({ params }: { params: Promise<{ org: string; event: string }> }) {
  const { org, event } = await params;
  const e = await getPublicEvent(org, event);
  const brand = brandOf(e.branding);
  const base = `/e/${e.orgSlug}/${e.slug}`;
  const few = e.state === "open" && e.spacesLeft !== null && e.capacity !== null && e.spacesLeft <= Math.max(10, e.capacity * 0.1);

  return (
    <BrandScope brand={brand}>
      <HostBand host={e.hostedBy || e.orgName} brand={brand} />
      <main id="main" className="flex-1 px-page py-6 pb-28 lg:pb-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={e.type === "free" ? "free" : "neutral"}>{e.type === "free" ? "Free" : "Paid"}</Pill>
                {few ? <Pill tone="accent">Few spaces left</Pill> : null}
                <Pill tone="neutral">{stateLabel[e.state]}</Pill>
                {e.category ? <span className="text-small text-ink-muted">{e.category}</span> : null}
              </div>
              <h1 className="mt-1 text-h1 md:text-display">{e.title}</h1>
              <p className="text-small text-ink-muted">Hosted by {e.hostedBy || e.orgName}</p>
            </div>

            {e.state === "full" ? (
              <div className="flex gap-3 rounded-md bg-surface-200 px-4 py-3 text-small">
                <span>
                  <strong>This event is full.</strong> All {e.capacity} spaces are taken. If you already registered, you can find your ticket below.
                </span>
              </div>
            ) : null}
            {e.state === "not-open" ? (
              <div className="rounded-md bg-surface-200 px-4 py-3 text-small">Registration opens soon. Check back, or save this page.</div>
            ) : null}

            <EventFacts event={e} />

            {e.type === "paid" && e.ticketTypes.length > 0 ? (
              <section aria-labelledby="tickets" className="flex flex-col gap-3">
                <h2 id="tickets" className="font-sans text-[18px] leading-6 font-semibold tracking-normal">
                  Tickets
                </h2>
                <ul className="m-0 list-none rounded-md border border-line bg-card p-0">
                  {e.ticketTypes.map((t) => (
                    <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-line px-4 py-3 first:border-t-0">
                      <span className="font-semibold">
                        {t.name}
                        {t.soldOut ? <span className="ml-2 text-small font-normal text-ink-muted">Sold out</span> : null}
                      </span>
                      <span className="text-[18px] leading-6 font-semibold tabular-nums">{naira(t.priceKobo)}</span>
                    </li>
                  ))}
                </ul>
                {e.earlyBird ? <p className="text-small text-ink-muted">Early-bird price on the first ticket until {formatWhen(e.earlyBird.endsAt)}.</p> : null}
              </section>
            ) : null}

            {e.description ? (
              <section aria-labelledby="about" className="flex flex-col gap-2">
                <h2 id="about" className="font-sans text-[18px] leading-6 font-semibold tracking-normal">
                  About this event
                </h2>
                <p className="whitespace-pre-line">{e.description}</p>
              </section>
            ) : null}

            {e.state === "open" && e.groupRegistration && e.paymentReady ? (
              <Link href={`${base}/register?group=1`} className="flex min-h-12 items-center justify-between gap-3 rounded-md border border-line bg-card px-4 py-2 text-ink no-underline hover:text-ink">
                <span>
                  <span className="block font-semibold">Coming with a group?</span>
                  <span className="block text-small text-ink-muted">Register up to 200 people at once</span>
                </span>
                <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="text-teal" />
              </Link>
            ) : null}
            <Link href="/find-my-ticket" className="flex min-h-12 items-center justify-between gap-3 rounded-md border border-line bg-card px-4 py-2 text-ink no-underline hover:text-ink">
              <span>
                <span className="block font-semibold">Already registered?</span>
                <span className="block text-small text-ink-muted">Find my ticket</span>
              </span>
              <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="text-teal" />
            </Link>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-6 flex flex-col gap-3 rounded-lg border border-line bg-card p-5">
              <div className="text-small text-ink-muted">{e.type === "free" ? "Free to attend" : "From"}</div>
              {e.type === "paid" && e.ticketTypes.length ? (
                <div className="font-display text-h1 tabular-nums">{naira(Math.min(...e.ticketTypes.map((t) => t.priceKobo)))}</div>
              ) : null}
              <Cta e={e} className="flex flex-col gap-2" />
            </div>
          </aside>
        </div>
        <PoweredBy />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface-100 px-page pt-3 pb-5 lg:hidden">
        <Cta e={e} className="flex flex-col gap-2" />
      </div>
    </BrandScope>
  );
}

export default function PublicEventPage(props: PageProps<"/e/[org]/[event]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <EventPage params={props.params} />
    </Suspense>
  );
}
