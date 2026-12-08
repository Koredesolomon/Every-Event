"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { Pill } from "@/components/ui";
import { cn } from "@/lib/cn";
import { EventPreview } from "./event-preview";
import { stepIndex, wizardSteps, type StepKey } from "./steps";
import { useWizard } from "./wizard-context";

function currentStep(pathname: string): StepKey {
  const match = pathname.match(/\/edit\/([a-z]+)$/);
  if (match) return (wizardSteps.find((s) => s.key === match[1])?.key ?? "details") as StepKey;
  return "type";
}

/**
 * The frame around all seven steps: top bar, step list on the left, a live preview on the right.
 * Steps are links, so anyone can jump around once a draft exists. Nothing is lost: each step saves on Continue.
 */
export function WizardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { event, live, draftType, saving, savedAt } = useWizard();
  const step = currentStep(pathname);
  const index = stepIndex(step);
  const view = { ...event, ...live };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-page py-2">
        <div className="flex items-center gap-4">
          <Logo href="/dashboard" className="w-[110px] sm:w-[110px]" />
          <span className="hidden font-semibold sm:inline">{event?.title ? event.title : "New event"}</span>
          <Pill tone={(event?.type ?? draftType) === "free" ? "free" : "neutral"}>{(event?.type ?? draftType) === "free" ? "Free" : "Paid"}</Pill>
        </div>
        <div className="flex items-center gap-3 sm:gap-4">
          <span role="status" className="inline-flex items-center gap-1.5 text-small text-checked-in">
            {saving ? (
              <span className="text-ink-muted">Saving…</span>
            ) : savedAt ? (
              <>
                <Check size={16} strokeWidth={2} aria-hidden="true" />
                Saved at {savedAt}
              </>
            ) : null}
          </span>
          <Link href="/events" className="flex min-h-11 items-center px-2 text-button font-semibold">
            Save and exit
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav aria-label="Steps" className="border-b border-line px-page py-4 lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:px-6 lg:py-8">
          <div className="pb-2 text-label text-ink-muted">
            STEP {index + 1} OF {wizardSteps.length}
          </div>
          <ol className="m-0 flex list-none gap-1 overflow-x-auto p-0 lg:flex-col">
            {wizardSteps.map((s, i) => {
              const done = i < index;
              const active = i === index;
              const reachable = i === 0 || Boolean(event);
              const inner = (
                <>
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-small font-semibold",
                      done && "bg-teal text-on-teal",
                      active && "box-border border-2 border-teal bg-lime text-ink",
                      !done && !active && "box-border border border-line-strong text-ink-muted",
                    )}
                  >
                    {done ? <Check size={16} strokeWidth={2.5} aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={cn("whitespace-nowrap", active ? "font-semibold text-ink" : done ? "text-ink" : "text-ink-muted")}>
                    {s.label}
                    {done ? <span className="sr-only"> (done)</span> : null}
                  </span>
                </>
              );
              return (
                <li key={s.key}>
                  {reachable ? (
                    <Link
                      href={s.path(event?.id)}
                      aria-current={active ? "step" : undefined}
                      className="flex min-h-11 items-center gap-3 px-1 text-button text-ink no-underline hover:text-ink"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <span className="flex min-h-11 items-center gap-3 px-1 text-button">{inner}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <main id="main" className="flex min-w-0 flex-1 flex-col px-page py-6 lg:py-8">
          {children}
        </main>

        <aside className="hidden w-[408px] shrink-0 border-l border-line bg-surface-200 px-11 py-8 xl:block">
          <EventPreview
            type={view.type ?? draftType}
            title={view.title}
            category={view.category}
            hostedBy={view.hostedBy}
            description={view.description}
            venue={view.venue}
            online={view.online}
            startsAt={view.startsAt}
            endsAt={view.endsAt}
            branding={view.branding}
          />
        </aside>
      </div>
    </div>
  );
}
