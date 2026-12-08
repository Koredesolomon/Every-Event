import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { PlanCard, type Plan } from "@/components/pricing/plan-card";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free. Choose a plan when you are ready.",
};

const plans: Plan[] = [
  {
    name: "One church",
    description: "For a single church running its own events.",
    price: "[Price]",
    features: [
      "Events, registration and QR tickets",
      "Paystack and bank transfer",
      "Offline check-in",
      "Attendance report for your church",
    ],
  },
  {
    name: "Several churches",
    description: "For a zone or group of churches that run events together.",
    price: "[Price]",
    featured: true,
    features: [
      "Everything in One church",
      "Reports by church and zone",
      "Team members with their own roles",
      "Group registration",
    ],
  },
  {
    name: "District or denomination",
    description: "For a district or denomination with many zones and churches.",
    price: "[Price]",
    features: [
      "Everything in Several churches",
      "Reports at every level, district down to church",
      "Each level sees only its own people",
      "Help setting up your structure",
    ],
  },
];

const questions = [
  {
    q: "Do my attendees pay anything to register?",
    a: "Not for a free event. For a paid event they pay the ticket price you set, in one Paystack step or by bank transfer.",
  },
  {
    q: "Do attendees need an account?",
    a: "No. They fill in a short form and get a QR ticket. They can find it again with their phone number or email.",
  },
  {
    q: "Does check-in work without internet?",
    a: "Yes. Download the list before the event, scan offline, and scans sync when the connection returns.",
  },
  {
    q: "Can I change plan later?",
    a: "[To be confirmed with the final plan rules]",
  },
];

export default function PricingPage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="flex flex-col items-start gap-4 px-page pt-10 pb-6 md:pt-16 md:pb-8">
        <h1 className="text-[36px] leading-[42px] md:text-display">Plans for every size of church</h1>
        <p className="w-full text-[18px] leading-7 text-ink-muted md:w-3/5 md:text-[20px] md:leading-[30px]">
          Start free. Choose a plan when you are ready.
        </p>
        <div className="flex w-full items-start gap-3 rounded-md bg-warning-soft px-4 py-3 text-small text-warning md:w-3/5">
          <TriangleAlert size={20} strokeWidth={1.5} aria-hidden="true" className="mt-px shrink-0" />
          <span>
            <strong className="font-semibold">Prices to be confirmed.</strong> Plan names, limits and prices below
            are placeholders until they are set.
          </span>
        </div>
      </section>

      <section aria-label="Plans" className="grid grid-cols-1 items-stretch gap-6 px-page pt-4 pb-12 md:grid-cols-2 md:pb-16 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard key={plan.name} plan={plan} />
        ))}
      </section>

      <section aria-labelledby="faq-heading" className="bg-surface-200">
        <div className="flex flex-col gap-6 px-page py-12 md:py-16">
          <h2 id="faq-heading" className="text-h1">
            Questions
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {questions.map(({ q, a }) => (
              <div key={q} className="flex flex-col gap-2 rounded-md border border-line bg-surface-100 p-6">
                <h3 className="text-h3">{q}</h3>
                <p className="text-ink-muted">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="cta-heading" className="bg-teal-700 text-white">
        <div className="flex flex-wrap items-center justify-between gap-6 px-page py-12 md:py-16">
          <div className="flex flex-col gap-2">
            <h2 id="cta-heading" className="text-[28px] leading-8 md:text-[40px] md:leading-[44px]">
              Your first event, ready to share today.
            </h2>
            <p className="text-[18px] leading-7 text-teal-100">No card needed to start.</p>
          </div>
          <ButtonLink
            href="/sign-up"
            size="xl"
            className="border-lime bg-lime px-7 text-[#0f1f1f] hover:border-lime-300 hover:bg-lime-300 hover:text-[#0f1f1f]"
          >
            Start free
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
