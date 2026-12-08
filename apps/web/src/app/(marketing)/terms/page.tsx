import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      updated="November 2026"
      sections={[
        {
          heading: "Who these terms are for",
          body: (
            <>
              <p>
                EveryEvent is a service that helps churches and church groups create events, take registrations, issue QR tickets
                and check people in. These terms are between EveryEvent and the person or organisation that opens an account (the
                organiser).
              </p>
              <p>People who register for an event are not asked to open an account. How we treat their details is in the Privacy notice.</p>
            </>
          ),
        },
        {
          heading: "Your account",
          body: (
            <>
              <p>You must give true details when you sign up and keep your password private. You are responsible for what happens under your account, including what people you add to your team do.</p>
              <p>Tell us quickly at the contact page if you think someone else has used your account.</p>
            </>
          ),
        },
        {
          heading: "What organisers agree to",
          body: (
            <>
              <p>Use EveryEvent only for lawful events. Do not use it to collect money or details under false pretences, or to send messages people did not ask for.</p>
              <p>You decide your event details, prices, refund rules and who may attend. You are responsible for them being accurate.</p>
            </>
          ),
        },
        {
          heading: "Payments",
          body: (
            <>
              <p>
                Money for paid events goes from the attendee to you, through your own Paystack account or by bank transfer to your
                account. EveryEvent does not take a share of ticket sales.
              </p>
              <p>Your plan fee, once plans start, is shown on the pricing page and in your billing screen before you pay it.</p>
            </>
          ),
        },
        {
          heading: "Your data and ours",
          body: (
            <p>
              The event, registration and attendance information you collect stays yours. You give us permission to store and process it
              so the service can work. You can export it at any time.
            </p>
          ),
        },
        {
          heading: "When the service is not available",
          body: (
            <p>
              We work to keep EveryEvent running, and check-in is built to keep working without internet. We cannot promise it will
              never be interrupted, and we are not responsible for losses caused by an interruption that was outside our control.
            </p>
          ),
        },
        {
          heading: "Ending your account",
          body: (
            <p>
              You can stop using EveryEvent at any time. We may suspend an account that breaks these terms, and we will tell you why. After
              an account closes you can ask for your data to be exported or deleted.
            </p>
          ),
        },
        {
          heading: "Changes and contact",
          body: (
            <p>
              We will tell organisers by email before a change to these terms takes effect. Questions about them are welcome on the contact
              page.
            </p>
          ),
        },
      ]}
    />
  );
}
