import {
  ChartColumn,
  ChevronRight,
  CreditCard,
  Download,
  Mail,
  PenLine,
  Settings,
  Ticket,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/app/app-shell";

export const metadata: Metadata = { title: "More" };

const items: { href: string; icon: LucideIcon; title: string; text: string }[] = [
  { href: "/payments", icon: CreditCard, title: "Payments", text: "Bank transfers to confirm, refunds" },
  { href: "/team", icon: UserRound, title: "Team and roles", text: "Who can do what" },
  { href: "/coupons", icon: Ticket, title: "Coupons", text: "For paid events" },
  { href: "/communications", icon: Mail, title: "Communications", text: "Messages and reminders" },
  { href: "/where-from", icon: ChartColumn, title: "Where everyone came from", text: "By district, zone and church" },
  { href: "/exports", icon: Download, title: "Exports", text: "CSV downloads" },
  { href: "/settings", icon: Settings, title: "Settings", text: "Organisation and hierarchy" },
  { href: "/payment-setup", icon: CreditCard, title: "Paystack and bank", text: "How people pay you" },
  { href: "/brand-kit", icon: PenLine, title: "Brand kit", text: "Logo, colours, font" },
  { href: "/billing", icon: CreditCard, title: "Plan and billing", text: "Your plan and invoices" },
];

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" subtitle="Everything else for your organisation." />
      <ul className="m-0 list-none p-0">
        {items.map(({ href, icon: Icon, title, text }) => (
          <li key={href} className="border-t border-line last:border-b">
            <Link href={href} className="flex min-h-16 items-center gap-3.5 py-2.5 text-ink no-underline hover:text-ink">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-teal-soft text-teal">
                <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block text-small text-ink-muted">{text}</span>
              </span>
              <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="text-ink-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
