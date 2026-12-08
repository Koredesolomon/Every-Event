import type { Metadata } from "next";
import { TicketsStep } from "@/components/wizard/steps/tickets-step";

export const metadata: Metadata = { title: "Tickets and check-in" };

export default function Page() {
  return <TicketsStep />;
}
