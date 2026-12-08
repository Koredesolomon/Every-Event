import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StatusPill } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Top strip of a check-in screen: a back arrow, an optional title, and the sample-data pill. */
export function CheckInBar({ back, backLabel, title, right }: { back?: string; backLabel?: string; title?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-2 border-b border-line px-3 py-2">
      {back ? (
        <Link href={back} aria-label={backLabel ?? "Back"} className="flex size-11 items-center justify-center text-teal">
          <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
        </Link>
      ) : (
        <span className="px-3 font-semibold">{title}</span>
      )}
      {back && title ? <span className="font-semibold">{title}</span> : null}
      {right ?? <StatusPill status="sample" />}
    </div>
  );
}

/** One column the width of the screen. These screens are used standing up, on a phone, in one hand. */
export function CheckInPage({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex min-h-dvh flex-1 flex-col", className)}>{children}</div>;
}
