import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <main className="px-page py-8 md:py-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-3">
          <h1 className="text-h1 md:text-display">Talk to us</h1>
          <p className="text-body text-ink-muted">
            Questions about plans, setting up your first event, or something that is not working. Write to us and a
            person will reply.
          </p>
          <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0 text-small text-ink-muted">
            <li>Usually a reply within two working days.</li>
            <li>For help with a ticket, include the event name and the email you registered with.</li>
          </ul>
        </div>
        <ContactForm />
      </div>
    </main>
  );
}
