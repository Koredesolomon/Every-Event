"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { EventPatch } from "@everyevent/shared";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { wizardSteps, stepIndex, type StepKey } from "./steps";
import { useWizard } from "./wizard-context";

type Props = {
  step: StepKey;
  title: string;
  intro?: ReactNode;
  /** The values this step saves when Continue is pressed. Return null to block with `error`. */
  collect: () => { patch: EventPatch; error?: never } | { error: string; patch?: never };
  onFieldErrors?: (errors: Record<string, string>) => void;
  children: ReactNode;
};

/** Title, the step's fields, and Back / Continue. Continue saves first, and only moves on when the save worked. */
export function StepFrame({ step, title, intro, collect, onFieldErrors, children }: Props) {
  const router = useRouter();
  const { event, save, saving } = useWizard();
  const [error, setError] = useState<string | null>(null);
  const index = stepIndex(step);
  const prev = wizardSteps[index - 1];
  const next = wizardSteps[index + 1];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!event || !next) return;
    const collected = collect();
    if (collected.error !== undefined) {
      setError(collected.error);
      return;
    }
    setError(null);
    const result = await save(collected.patch);
    if (!result.ok) {
      setError(result.message);
      onFieldErrors?.(result.fieldErrors);
      return;
    }
    router.push(next.path(event.id));
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-6">
      <div className="flex max-w-[560px] flex-1 flex-col gap-6">
        <h1 className="text-h1">{title}</h1>
        {intro ? <p className="-mt-3 text-ink-muted">{intro}</p> : null}
        {error ? <Alert tone="error" title={error} /> : null}
        {children}
      </div>
      <div className="flex max-w-[560px] items-center justify-between border-t border-line pt-4">
        {prev && event ? (
          <ButtonLink href={prev.path(event.id)} variant="secondary">
            Back
          </ButtonLink>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" loading={saving} className="min-w-[140px]">
          Continue
        </Button>
      </div>
    </form>
  );
}
