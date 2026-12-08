import Link from "next/link";
import { cn } from "@/lib/cn";

const links = [
  { href: "/pricing", label: "Pricing", phoneOnly: true },
  { href: "/contact", label: "Contact", desktopOnly: true },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy", desktopOnly: true },
];

/**
 * Marketing footer. Desktop: Contact, Terms, Privacy. Phones: Pricing and Terms.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="flex flex-wrap items-center justify-between px-page pt-1 pb-3 sm:py-2">
        <span className="text-small text-ink-muted">© 2026 EveryEvent</span>
        <nav aria-label="Footer" className="flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "flex min-h-11 items-center px-3 text-small text-ink-muted no-underline hover:text-teal",
                l.phoneOnly && "sm:hidden",
                l.desktopOnly && "hidden sm:flex",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
