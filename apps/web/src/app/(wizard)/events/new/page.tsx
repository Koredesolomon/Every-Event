import type { Metadata } from "next";
import { Suspense } from "react";
import { TypeStep } from "@/components/wizard/steps/type-step";
import { WizardProvider } from "@/components/wizard/wizard-context";
import { WizardShell } from "@/components/wizard/wizard-shell";

export const metadata: Metadata = { title: "New event" };

async function Start({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  return (
    <WizardProvider initial={null} initialType={type === "paid" ? "paid" : "free"}>
      <WizardShell>
        <TypeStep />
      </WizardShell>
    </WizardProvider>
  );
}

export default function NewEventPage(props: PageProps<"/events/new">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Start searchParams={props.searchParams as Promise<{ type?: string }>} />
    </Suspense>
  );
}
