import { Suspense, type ReactNode } from "react";
import { WizardProvider } from "@/components/wizard/wizard-context";
import { WizardShell } from "@/components/wizard/wizard-shell";
import { getEvent } from "@/lib/api";

async function Draft({ params, children }: { params: Promise<{ id: string }>; children: ReactNode }) {
  const { id } = await params;
  const event = await getEvent(id);
  return (
    <WizardProvider initial={event}>
      <WizardShell>{children}</WizardShell>
    </WizardProvider>
  );
}

export default function EditLayout(props: LayoutProps<"/events/[id]/edit">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Draft params={props.params}>{props.children}</Draft>
    </Suspense>
  );
}
