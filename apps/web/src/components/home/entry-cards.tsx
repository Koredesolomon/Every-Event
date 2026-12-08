import { CalendarPlus, ScanLine } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui";

type EntryCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  delay: string;
  children: ReactNode;
};

function EntryCard({ icon, title, description, delay, children }: EntryCardProps) {
  return (
    <div
      style={{ animationDelay: delay }}
      className="flex animate-rise flex-col gap-4 rounded-lg border border-line bg-surface-100 p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(15,31,31,0.10)] md:p-7"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-teal-soft text-teal">{icon}</span>
      <div className="flex flex-col gap-1">
        <h2 className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">{title}</h2>
        <p className="text-small text-ink-muted">{description}</p>
      </div>
      <div className="mt-auto flex flex-col gap-1">{children}</div>
    </div>
  );
}

/** The two doors into the product: organisers and check-in staff. */
export function EntryCards() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <EntryCard
        delay="0.15s"
        icon={<CalendarPlus size={24} strokeWidth={1.5} aria-hidden="true" />}
        title="I organise events"
        description="Create an event in a few steps, share one link and get a clean attendance report."
      >
        <ButtonLink href="/sign-up" size="lg" fullWidth>
          Start free
        </ButtonLink>
        <ButtonLink href="/sign-in" variant="text" fullWidth>
          Sign in
        </ButtonLink>
      </EntryCard>

      <EntryCard
        delay="0.3s"
        icon={<ScanLine size={24} strokeWidth={1.5} aria-hidden="true" />}
        title="I check people in"
        description="Scan tickets at the door, even without internet."
      >
        <ButtonLink href="/check-in" variant="secondary" size="lg" fullWidth>
          Open check-in
        </ButtonLink>
        {/* Keeps both cards the same height. */}
        <div aria-hidden="true" className="h-11" />
      </EntryCard>
    </div>
  );
}
