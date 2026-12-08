import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandScope, PoweredBy } from "@/components/public/public-frame";
import { RegisterFlow } from "@/components/public/register-flow";
import { ButtonLink } from "@/components/ui";
import { brandOf } from "@/lib/brand";
import { getPublicEvent } from "@/lib/public-api";

export const metadata: Metadata = { title: "Register" };

async function Register({ params, searchParams }: { params: Promise<{ org: string; event: string }>; searchParams: Promise<{ group?: string }> }) {
  const [{ org, event }, { group }] = await Promise.all([params, searchParams]);
  const e = await getPublicEvent(org, event);
  const brand = brandOf(e.branding);
  const back = `/e/${e.orgSlug}/${e.slug}`;
  const closed = e.state !== "open" || !e.paymentReady;

  return (
    <BrandScope brand={brand}>
      <div className="flex min-h-14 items-center border-b border-line px-3 py-2">
        <Link href={back} aria-label={`Back to ${e.title}`} className="flex size-11 items-center justify-center text-teal">
          <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <span className="truncate font-semibold">{e.title}</span>
      </div>
      <main id="main" className="flex-1 px-page py-6">
        {closed ? (
          <div className="flex flex-col gap-4">
            <h1 className="text-h1">Registration is not open</h1>
            <p className="text-ink-muted">
              {!e.paymentReady && e.state === "open" ? "The church is still setting up payment. Please check back soon." : "This event is not taking registrations right now."}
            </p>
            <ButtonLink href={back} variant="secondary">
              Back to the event
            </ButtonLink>
          </div>
        ) : (
          <RegisterFlow event={e} startAsGroup={group === "1"} />
        )}
        <PoweredBy />
      </main>
    </BrandScope>
  );
}

export default function RegisterPage(props: PageProps<"/e/[org]/[event]/register">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Register params={props.params} searchParams={props.searchParams as Promise<{ group?: string }>} />
    </Suspense>
  );
}
