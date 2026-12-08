import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/lib/session";

async function Gate({ children }: { children: ReactNode }) {
  await requireUser();
  return <>{children}</>;
}

export default function CheckInLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
