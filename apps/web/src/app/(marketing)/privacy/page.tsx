import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice"
      updated="November 2026"
      sections={[
        {
          heading: "What this covers",
          body: (
            <p>
              This explains what personal details EveryEvent holds, why, and what you can ask us to do with them. It covers organisers who
              have an account and people who register for an organiser&apos;s event.
            </p>
          ),
        },
        {
          heading: "What we collect",
          body: (
            <>
              <p>
                <strong className="text-ink">Organisers:</strong> name, email, organisation name, password (stored scrambled, never in plain text) and
                the sign-in sessions on your devices.
              </p>
              <p>
                <strong className="text-ink">Attendees:</strong> the details the organiser asks for on the registration form, such as name, phone,
                email, church, zone and district. Also your ticket, payment status and the time you were checked in.
              </p>
            </>
          ),
        },
        {
          heading: "Why we use it",
          body: (
            <>
              <p>To run the service: create accounts, take registrations, issue tickets, check people in and produce the organiser&apos;s reports.</p>
              <p>To email you things you need, such as a confirmation, a ticket or a password reset. We do not sell personal details or use them for advertising.</p>
            </>
          ),
        },
        {
          heading: "Who the organiser is, and who we are",
          body: (
            <p>
              For attendee details, the organiser decides what to ask for and is responsible for how they use it. EveryEvent stores and
              processes those details on the organiser&apos;s behalf. If you want your details changed or removed, ask the organiser, or write to
              us and we will pass your request on.
            </p>
          ),
        },
        {
          heading: "Who else sees it",
          body: (
            <p>
              Only the people the organiser lets in as team members, and the services we need to run the product, such as our hosting and email
              providers, and Paystack when you pay by card. We share only what each of them needs.
            </p>
          ),
        },
        {
          heading: "How long we keep it",
          body: (
            <p>
              Organiser data is kept while the account is open. Attendee records are kept for as long as the organiser keeps the event, and are
              deleted when the organiser deletes the event or the account is closed.
            </p>
          ),
        },
        {
          heading: "Your choices",
          body: (
            <p>
              You can ask to see, correct, export or delete your details. Write to us from the contact page. We follow the Nigeria Data
              Protection Act 2023 and will tell you how we have handled your request.
            </p>
          ),
        },
        {
          heading: "Cookies",
          body: (
            <p>
              We use one cookie to keep you signed in, and the check-in tool stores the ticket list on the phone being used so it works offline.
              We do not use advertising cookies.
            </p>
          ),
        },
      ]}
    />
  );
}
