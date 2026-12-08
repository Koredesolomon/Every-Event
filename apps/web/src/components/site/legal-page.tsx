import type { ReactNode } from "react";
import { Alert } from "@/components/ui";

export type LegalSection = { heading: string; body: ReactNode };

/** A long-form notice: plain headings and paragraphs, easy to read on a phone. */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <main className="flex flex-col gap-6 px-page py-8 md:py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-h1 md:text-display">{title}</h1>
        <p className="text-small text-ink-muted">Last updated {updated}</p>
      </div>
      <Alert tone="warning" title="Draft for review">
        This is a plain-language draft. Have a lawyer review it before the product opens to the public.
      </Alert>
      <div className="flex flex-col gap-8">
        {sections.map((s, i) => (
          <section key={s.heading} aria-labelledby={`s${i}`} className="flex flex-col gap-2">
            <h2 id={`s${i}`} className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
              {i + 1}. {s.heading}
            </h2>
            <div className="flex flex-col gap-3 text-ink-muted">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
