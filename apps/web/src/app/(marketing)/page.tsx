import { Check } from "lucide-react";
import { CheckInDemo } from "@/components/home/checkin-demo";
import { EntryCards } from "@/components/home/entry-cards";
import { StepsStrip } from "@/components/home/steps-strip";

const assurances = [
  "Free events never show a price",
  "Paid events: Paystack or bank transfer",
  "Every person counted by church, zone and district",
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col justify-center gap-6 px-page py-8 md:gap-10 md:py-12">
      <div className="flex animate-rise flex-col items-start gap-1 text-left md:items-center md:gap-2 md:text-center">
        <h1 className="text-[36px] leading-[42px] md:text-display">Church events, organised.</h1>
        <p className="w-full text-body text-ink-muted md:w-3/5 md:text-[18px] md:leading-7">
          EveryEvent runs the whole event: registration, payment, QR tickets, check-in and the attendance
          report. Free to start.
        </p>
      </div>
      <EntryCards />
      <StepsStrip />
      <CheckInDemo />

      <ul className="m-0 flex animate-rise list-none flex-wrap justify-center gap-x-7 gap-y-3 p-0 text-small [animation-delay:1s]">
        {assurances.map((text) => (
          <li key={text} className="flex items-center gap-2">
            <Check size={18} strokeWidth={2} aria-hidden="true" className="text-checked-in" />
            {text}
          </li>
        ))}
      </ul>
    </main>
  );
}