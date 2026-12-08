"use client";

import {
  CalendarDays,
  ScanLine,
  ChartColumn,
  CreditCard,
  Ellipsis,
  House,
  Settings,
  Ticket,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { can, type Role } from "@everyevent/shared";
import { cn } from "@/lib/cn";

type Item = { href: string; label: string; icon: LucideIcon; show?: (role: Role) => boolean };

// Screens a person cannot use are left out, not greyed out.
const notCheckInOnly = (role: Role) => role !== "checkin" && role !== "staff";

const sideItems: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: House, show: notCheckInOnly },
  { href: "/events", label: "Events", icon: CalendarDays, show: notCheckInOnly },
  { href: "/check-in", label: "Check-in", icon: ScanLine, show: (r) => can(r, "checkin") },
  { href: "/registrations", label: "Registrations", icon: Users, show: (r) => can(r, "registrations.read") },
  { href: "/payments", label: "Payments", icon: CreditCard, show: (r) => can(r, "payments.read") },
  { href: "/reports", label: "Reports", icon: ChartColumn, show: (r) => can(r, "reports.read") },
  { href: "/coupons", label: "Coupons", icon: Ticket, show: (r) => can(r, "payments.read") },
  { href: "/team", label: "Team", icon: UserRound, show: (r) => can(r, "team.read") },
  { href: "/settings", label: "Settings", icon: Settings, show: (r) => can(r, "hierarchy.manage") || can(r, "settings.manage") },
];

const bottomItems: Item[] = [
  { href: "/dashboard", label: "Home", icon: House, show: notCheckInOnly },
  { href: "/events", label: "Events", icon: CalendarDays, show: notCheckInOnly },
  { href: "/check-in", label: "Check-in", icon: ScanLine, show: (r) => can(r, "checkin") && !notCheckInOnly(r) },
  { href: "/registrations", label: "Registrations", icon: Users, show: (r) => can(r, "registrations.read") },
  { href: "/reports", label: "Reports", icon: ChartColumn, show: (r) => can(r, "reports.read") },
  { href: "/more", label: "More", icon: Ellipsis },
];

function useIsCurrent() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop sidebar links. */
export function SideNav({ role }: { role: Role }) {
  const isCurrent = useIsCurrent();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {sideItems.filter((i) => !i.show || i.show(role)).map(({ href, label, icon: Icon }) => {
        const current = isCurrent(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 text-button font-semibold no-underline",
              current ? "bg-teal-soft text-teal-hover" : "text-ink hover:bg-surface-200 hover:text-ink",
            )}
          >
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Phone tab bar, stuck to the bottom. Pages that live under More keep More lit. */
export function BottomNav({ role }: { role: Role }) {
  const isCurrent = useIsCurrent();
  const pathname = usePathname();
  const items = bottomItems.filter((i) => !i.show || i.show(role));
  const onMore = !items.slice(0, -1).some((i) => isCurrent(i.href)) && pathname !== "/dashboard";
  return (
    <nav aria-label="Main" className="sticky bottom-0 flex border-t border-line bg-surface-100 lg:hidden">
      {items.map(({ href, label, icon: Icon }) => {
        const current = href === "/more" ? onMore : isCurrent(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] leading-[14px] font-semibold no-underline",
              current ? "text-teal shadow-[inset_0_3px_0_var(--ee-teal)]" : "text-ink-muted hover:text-ink",
            )}
          >
            <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
