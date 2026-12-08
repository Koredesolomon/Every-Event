"use client";

import Link from "next/link";
import { useState } from "react";
import { EVENT_CATEGORIES, HEADING_FONTS, readableOn, type Branding } from "@everyevent/shared";
import { SelectField, TextAreaField, TextField } from "@/components/ui";
import { ColourField } from "@/components/ui/colour-field";
import { cn } from "@/lib/cn";
import { StepFrame } from "../step-frame";
import { useWizard } from "../wizard-context";

const defaults: Branding = { mode: "default", main: "#0f5c5c", accent: "#c7db5a", headingFont: "Fraunces" };

export function DetailsStep() {
  const { event, setLive } = useWizard();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [title, setTitle] = useState(event?.title ?? "");
  const [category, setCategory] = useState(event?.category ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [hostedBy, setHostedBy] = useState(event?.hostedBy ?? "");
  const [branding, setBranding] = useState<Branding>({ ...defaults, ...event?.branding });

  const live = <K extends "title" | "category" | "description" | "hostedBy">(key: K, setter: (v: string) => void) => (v: string) => {
    setter(v);
    setLive({ [key]: v });
  };
  const updateBranding = (next: Branding) => {
    setBranding(next);
    setLive({ branding: next });
  };
  const custom = branding.mode === "custom";
  const [kitNote, setKitNote] = useState("");
  /** Copies the saved kit into this event, so later kit changes don't surprise a published event. */
  async function applyKit() {
    const r = await fetch("/api/organisation/brand-kit").catch(() => null);
    if (!r?.ok) return setKitNote("We could not load your brand kit. Try again.");
    const kit = (await r.json()) as Omit<Branding, "mode">;
    setKitNote("");
    updateBranding({ mode: "brand-kit", main: kit.main, accent: kit.accent, headingFont: kit.headingFont });
  }
  const contrast = readableOn(branding.main);
  const validHex = /^#[0-9a-fA-F]{6}$/.test(branding.main) && /^#[0-9a-fA-F]{6}$/.test(branding.accent);

  return (
    <StepFrame
      step="details"
      title="Tell people about it"
      onFieldErrors={setErrors}
      collect={() =>
        !title.trim()
          ? { error: "Give the event a title before you continue." }
          : custom && !validHex
            ? { error: "Colours need to look like #0f5c5c." }
            : { patch: { title, category, description, hostedBy, branding } }
      }
    >
      <TextField label="Event title" value={title} onChange={(e) => live("title", setTitle)(e.target.value)} error={errors.title} maxLength={120} />
      <SelectField label="Category" value={category} onChange={(e) => live("category", setCategory)(e.target.value)} error={errors.category}>
        <option value="">Choose one</option>
        {EVENT_CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </SelectField>
      <TextAreaField
        label="Description"
        rows={5}
        value={description}
        onChange={(e) => live("description", setDescription)(e.target.value)}
        hint="Plain text. A few sentences is enough."
        error={errors.description}
      />
      <TextField label="Hosted by" value={hostedBy} onChange={(e) => live("hostedBy", setHostedBy)(e.target.value)} hint="People see this on the event page." />

      <section aria-labelledby="branding" className="flex flex-col gap-4 border-t border-line pt-6">
        <div>
          <h2 id="branding" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Your branding
          </h2>
          <p className="text-small text-ink-muted">Make the event page, ticket and emails look like your church.</p>
        </div>
        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-2 text-small font-semibold">Branding to use</legend>
          {(
            [
              { mode: "default", label: "EveryEvent default", text: "Teal and lime." },
              { mode: "brand-kit", label: "My brand kit", text: "Your organisation's saved colours and font." },
              { mode: "custom", label: "Custom for this event", text: "Set your own below." },
            ] as const
          ).map((o) => (
            <label key={o.mode} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-md border bg-card p-3", branding.mode === o.mode ? "border-2 border-teal p-[11px]" : "border-line-strong")}>
              <input type="radio" name="branding" checked={branding.mode === o.mode} onChange={() => (o.mode === "brand-kit" ? applyKit() : updateBranding({ ...branding, mode: o.mode }))} className="mt-1 size-5 accent-teal" />
              <span>
                <span className="block font-semibold">{o.label}</span>
                <span className="block text-small text-ink-muted">{o.text}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {kitNote ? <p className="text-small text-error">{kitNote}</p> : null}
        {branding.mode === "brand-kit" ? (
          <p className="text-small text-ink-muted">
            Using your brand kit. Change it any time in <Link href="/brand-kit">Settings, Brand kit</Link>; events you have already saved keep their colours until you pick the kit again.
          </p>
        ) : null}
        {custom ? (
          <div className="flex flex-col gap-4">
            <ColourField label="Main colour" hint="Buttons, headings and the ticket header." value={branding.main} onChange={(v) => updateBranding({ ...branding, main: v })} />
            <ColourField label="Accent colour" hint="Highlights and the ticket stripe." value={branding.accent} onChange={(v) => updateBranding({ ...branding, accent: v })} />
            {validHex ? (
              <p className={cn("rounded-md px-4 py-3 text-small", contrast.ratio >= 4.5 ? "bg-checked-in-soft text-checked-in" : "bg-warning-soft text-warning")}>
                <strong>{contrast.ratio >= 4.5 ? "Easy to read." : "Hard to read."}</strong>{" "}
                {contrast.text === "#ffffff" ? "White" : "Dark"} text on your main colour has a contrast of {contrast.ratio.toFixed(1)} to 1.
                {contrast.ratio < 4.5 ? " Pick a darker or lighter colour." : ""} Your accent is used for fills and highlights, never for text.
              </p>
            ) : null}
            <SelectField label="Heading font" value={branding.headingFont} onChange={(e) => updateBranding({ ...branding, headingFont: e.target.value as Branding["headingFont"] })} hint="Body text stays easy to read in every font.">
              {HEADING_FONTS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </SelectField>
          </div>
        ) : null}
      </section>
    </StepFrame>
  );
}
