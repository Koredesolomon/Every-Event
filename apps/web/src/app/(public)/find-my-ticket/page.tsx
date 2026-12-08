import type { Metadata } from "next";
import { FindTicketForm } from "@/components/public/find-ticket-form";
import { PoweredBy } from "@/components/public/public-frame";
import { Logo } from "@/components/layout/logo";

export const metadata: Metadata = { title: "Find my ticket" };

export default function FindMyTicketPage() {
  return (
    <main id="main" className="flex min-h-dvh flex-1 flex-col gap-6 px-page py-8">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">Find my ticket</h1>
        <p className="text-ink-muted">Enter the email you registered with and we&apos;ll send your ticket again. You don&apos;t need an account.</p>
      </div>
      <FindTicketForm />
      <PoweredBy />
    </main>
  );
}
