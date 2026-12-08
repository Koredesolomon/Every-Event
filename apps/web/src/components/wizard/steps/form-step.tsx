"use client";

import { Lock, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormQuestion } from "@everyevent/shared";
import { Button, SelectField, TextField, Toggle } from "@/components/ui";
import { StepFrame } from "../step-frame";
import { useWizard } from "../wizard-context";

const standard = [
  { label: "Full name", note: "Always asked" },
  { label: "Email", note: "Always asked" },
  { label: "Phone number", note: "Always asked" },
  { label: "Church, zone and district", note: "People search and pick, so your reports are right. Always asked" },
];

const kinds = { short: "Short answer", yesno: "Yes or no", choice: "Pick from a list" } as const;

export function FormStep() {
  const { event } = useWizard();
  const [questions, setQuestions] = useState<FormQuestion[]>(event?.formQuestions ?? []);

  const update = (id: string, change: Partial<FormQuestion>) => setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, ...change } : q)));

  return (
    <StepFrame
      step="form"
      title="What should the form ask?"
      intro="What do you need to know about each person?"
      collect={() => {
        if (questions.some((q) => !q.label.trim())) return { error: "Every question needs its wording, or remove it." };
        if (questions.some((q) => q.kind === "choice" && q.options.length < 2)) return { error: "A pick-from-a-list question needs at least two choices." };
        return { patch: { formQuestions: questions } };
      }}
    >
      <section aria-labelledby="std" className="flex flex-col">
        <h2 id="std" className="mb-1 font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Standard questions
        </h2>
        <ul className="m-0 list-none p-0">
          {standard.map((q) => (
            <li key={q.label} className="flex items-start gap-3 border-t border-line py-3">
              <Lock size={16} aria-hidden="true" className="mt-1 shrink-0 text-ink-muted" />
              <div>
                <div className="font-semibold">{q.label}</div>
                <div className="text-small text-ink-muted">{q.note}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="own" className="flex flex-col gap-4">
        <h2 id="own" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Your own questions
        </h2>
        {questions.map((q, i) => (
          <div key={q.id} className="flex flex-col gap-3 rounded-md border border-line bg-card p-4">
            <TextField label={`Question ${i + 1}`} value={q.label} onChange={(e) => update(q.id, { label: e.target.value })} placeholder="For example: Any dietary needs?" />
            <SelectField label="Answer type" value={q.kind} onChange={(e) => update(q.id, { kind: e.target.value as FormQuestion["kind"] })}>
              {Object.entries(kinds).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
            {q.kind === "choice" ? (
              <TextField
                label="Choices"
                value={q.options.join(", ")}
                onChange={(e) => update(q.id, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })}
                hint="Separate the choices with commas."
              />
            ) : null}
            <Toggle label="Required" checked={q.required} onChange={(required) => update(q.id, { required })} />
            <Button variant="text" className="self-start" icon={<Trash2 size={18} aria-hidden="true" />} onClick={() => setQuestions((qs) => qs.filter((x) => x.id !== q.id))}>
              Remove question
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          className="self-start"
          icon={<Plus size={18} aria-hidden="true" />}
          onClick={() => setQuestions((qs) => [...qs, { id: `q${Date.now().toString(36)}`, label: "", kind: "short", required: false, options: [] }])}
        >
          Add question
        </Button>
      </section>
    </StepFrame>
  );
}
