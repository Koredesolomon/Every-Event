import { Check } from "lucide-react";
import { ButtonLink, Pill } from "@/components/ui";
import { cn } from "@/lib/cn";

export type Plan = {
  name: string;
  description: string;
  /** Prices are not set yet, so this shows a placeholder. */
  price: string;
  features: string[];
  /** The plan most churches pick. It gets the strong outline, a pill and the filled button. */
  featured?: boolean;
};

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-md bg-surface-100 p-7",
        // From md the cards share row tracks, so headings, prices and buttons line up across cards.
        "md:row-span-5 md:grid md:grid-rows-subgrid",
        plan.featured ? "border-2 border-teal" : "border border-line",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h2">{plan.name}</h2>
        {plan.featured ? <Pill tone="free">Most common</Pill> : null}
      </div>
      <p className="text-small text-ink-muted">{plan.description}</p>
      <div className="text-[32px] leading-[38px] font-semibold text-ink-muted tabular-nums">{plan.price}</div>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-small">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2.5">
            <Check size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-checked-in" />
            {feature}
          </li>
        ))}
      </ul>
      <ButtonLink
        href="/sign-up"
        size="lg"
        variant={plan.featured ? "primary" : "secondary"}
        fullWidth
        className="mt-auto"
      >
        Start free
      </ButtonLink>
    </div>
  );
}
