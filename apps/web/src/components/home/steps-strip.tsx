import { CalendarDays, ChartColumn, FileText, ScanLine, Ticket } from "lucide-react";
import type { ReactNode } from "react";

const steps: { title: string; text: string; icon: ReactNode; rise: string; glow: string }[] = [
  { title: "Create", text: "Set up in a few steps", icon: <CalendarDays />, rise: "0.9s", glow: "1.6s" },
  { title: "Register and pay", text: "A short form. Paystack or bank transfer for paid events.", icon: <FileText />, rise: "1s", glow: "2.2s" },
  { title: "Ticket", text: "A QR ticket for everyone", icon: <Ticket />, rise: "1.1s", glow: "2.8s" },
  { title: "Check in", text: "Scan at the door, even offline", icon: <ScanLine />, rise: "1.3s", glow: "3.4s" },
  { title: "Report", text: "Who came, by church, zone and district", icon: <ChartColumn />, rise: "1.4s", glow: "4s" },
];

/** Five steps from sign-up to the attendance report. A list on phones, a row with a dotted line from lg. */
export function StepsStrip() {
  return (
    <section
      aria-labelledby="steps-heading"
      className="flex animate-rise flex-col gap-5 rounded-lg border border-line px-4 py-6 [animation-delay:0.8s]"
    >
      <h2 id="steps-heading" className="px-2 font-sans text-small font-semibold tracking-normal text-ink-muted">
        Five steps, from sign-up to attendance report
      </h2>
      <ol className="relative m-0 grid list-none grid-cols-1 gap-5 p-0 lg:grid-cols-5 lg:gap-x-3 lg:gap-y-5">
        <span
          aria-hidden="true"
          className="absolute top-6 right-[10%] left-[10%] hidden border-t-2 border-dotted border-[#b9c9c9] lg:block"
        />
        {steps.map((step, i) => (
          <li
            key={step.title}
            style={{ animationDelay: step.rise }}
            className="flex animate-rise items-center gap-4 lg:flex-col lg:gap-2.5 lg:text-center"
          >
            <span
              style={{ animationDelay: step.glow }}
              className="animate-glow relative z-[1] flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface-100 text-teal [&>svg]:size-[22px] [&>svg]:stroke-[1.5]"
            >
              {step.icon}
            </span>
            <span className="flex flex-col gap-0.5 lg:items-center">
              <span className="text-label tracking-[0.04em] text-teal">STEP {i + 1}</span>
              <span className="text-[15px] leading-5 font-semibold">{step.title}</span>
              <span className="text-[13px] leading-[18px] text-ink-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
