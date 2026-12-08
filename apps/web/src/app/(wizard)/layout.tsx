import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { can } from "@everyevent/shared";
import { requireUser } from "@/lib/session";

async function Gate({ children }: { children: ReactNode }) {
  const user = await requireUser();
  // Only owners and admins create events. Everyone else goes back to where they belong.
  if (!can(user.organisation?.role, "events.write")) redirect("/dashboard");
  return <>{children}</>;
}

export default function WizardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
