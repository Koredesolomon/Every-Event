import type { ReactNode } from "react";

/** Public pages have no site header: attendees arrive from a link and leave when they have their ticket. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
