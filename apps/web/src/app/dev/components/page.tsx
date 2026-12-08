import { Plus } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Alert,
  Button,
  ButtonLink,
  CellPrimary,
  CheckInResult,
  DataHead,
  DataRow,
  DataTable,
  EmptyState,
  QrTicket,
  SeatsLeftPill,
  SelectField,
  SkeletonCard,
  StatCard,
  StatusPill,
  Tabs,
  TextAreaField,
  TextField,
  Toast,
  WizardSteps,
} from "@/components/ui";
import { ToggleDemo } from "./toggle-demo";

export const metadata: Metadata = { title: "Components", robots: { index: false } };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h2">{title}</h2>
      {children}
    </section>
  );
}

const cols = "2fr 1.4fr 1fr 1fr";

export default function ComponentsPage() {
  return (
    <main className="flex w-full flex-col gap-10 px-page py-12">
      <h1 className="text-h1">Components</h1>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-6">
          <Button>Register</Button>
          <Button variant="secondary">Download QR poster</Button>
          <Button variant="danger">Cancel event</Button>
          <Button variant="text">Skip for now</Button>
          <Button variant="secondary" icon={<Plus size={18} aria-hidden="true" />}>Copy link</Button>
          <Button disabled>Continue</Button>
          <Button loading>Saving…</Button>
          <Button size="xl">Scan next ticket</Button>
          <ButtonLink href="/dev/components" variant="secondary">Link button</ButtonLink>
        </div>
      </Section>

      <Section title="Fields">
        <div className="grid gap-6 md:grid-cols-4">
          <TextField label="Email" placeholder="tolu@example.com" hint="We send your ticket here" />
          <TextField label="Full name" defaultValue="Tolu Adeyemi" />
          <TextField label="Phone" defaultValue="0803 12" error="Enter 11 digits, like 0803 123 4567" />
          <TextField label="Ticket code" defaultValue="EE-TKT-7K3M9Q" disabled />
          <SelectField label="Church" defaultValue="grace">
            <option value="grace">Grace Chapel, Zone 3</option>
            <option value="hope">Hope Assembly, Zone 1</option>
          </SelectField>
          <TextAreaField label="Notes for the team" hint="Optional" />
        </div>
        <ToggleDemo />
      </Section>

      <Section title="Pills">
        <div className="flex flex-wrap items-center gap-4">
          <StatusPill status="free" />
          <StatusPill status="confirmed" />
          <StatusPill status="pending_transfer" />
          <StatusPill status="already_checked_in" />
          <StatusPill status="payment_failed" />
          <StatusPill status="cancelled" />
          <StatusPill status="draft" />
          <SeatsLeftPill count={12} />
          <StatusPill status="sample" />
        </div>
      </Section>

      <Section title="Alerts">
        <div className="grid gap-4 md:grid-cols-2">
          <Alert title="Bank transfers need your approval">44 transfers are waiting. Open Payments to confirm each one.</Alert>
          <Alert tone="success" title="Payment received">₦5,000 from Tolu Adeyemi. Ticket EE-TKT-7K3M9Q sent.</Alert>
          <Alert tone="warning" title="You are offline">Scanning still works. We sync when you are back online.</Alert>
          <Alert tone="error" title="Payment failed">Your card was not charged. Try again or pay by bank transfer.</Alert>
        </div>
      </Section>

      <Section title="Cards and stats">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered" value="312" note="of 400 spaces" />
          <StatCard label="Money received" value="₦1,074,000" note="Paystack and bank transfer" />
          <StatCard label="Waiting for payment" value="44" note="bank transfers" />
          <StatCard label="Checked in" value="0" note="event not started" />
        </div>
      </Section>

      <Section title="Table">
        <DataTable>
          <DataHead columns={cols}>
            <div>Person</div>
            <div>Church</div>
            <div>Ticket</div>
            <div>Status</div>
          </DataHead>
          <DataRow columns={cols}>
            <CellPrimary title="Tolu Adeyemi" subtitle="tolu@example.com" />
            <div>Grace Chapel</div>
            <div>Adult</div>
            <div><StatusPill status="confirmed" /></div>
          </DataRow>
          <DataRow columns={cols}>
            <CellPrimary title="Amaka Obi" subtitle="amaka@example.com" />
            <div>Grace Chapel</div>
            <div>Student</div>
            <div><StatusPill status="pending_transfer" /></div>
          </DataRow>
        </DataTable>
      </Section>

      <Section title="Navigation">
        <div className="grid gap-10 md:grid-cols-2">
          <Tabs
            label="Event sections"
            items={[
              { href: "#overview", label: "Overview", current: true },
              { href: "#registrations", label: "Registrations" },
              { href: "#payments", label: "Payments" },
              { href: "#check-in", label: "Check-in" },
            ]}
          />
          <WizardSteps steps={["Basics", "Tickets", "Payment", "Publish"]} current={2} />
        </div>
      </Section>

      <Section title="Ticket, loading, empty, toast">
        <div className="flex flex-wrap items-start gap-8">
          <QrTicket
            eventTitle="Choir Night"
            when="Fri 20 Nov 2026, 6:00 PM WAT"
            qrValue="sample-token-not-a-real-ticket"
            code="EE-TKT-7K3M9Q"
            holder="Tolu Adeyemi"
            ticketType="Adult"
          />
          <div className="flex w-[340px] flex-col gap-6">
            <SkeletonCard />
            <EmptyState title="No events yet" action={<Button>Create event</Button>}>
              Create your first event to get a link people can register from.
            </EmptyState>
            <Toast message="Link copied" actionLabel="Undo" />
          </div>
        </div>
      </Section>

      <Section title="Check-in results">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <CheckInResult status="valid" detail="Tolu Adeyemi · Adult" />
          <CheckInResult status="already" detail="Scanned at 9:14 AM" />
          <CheckInResult status="wrong_event" detail="This ticket is for Choir Night" />
          <CheckInResult status="cancelled" detail="Ticket was refunded" />
        </div>
      </Section>
    </main>
  );
}
