"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { brandKitSchema, HEADING_FONTS, readableOn, type BrandKit } from "@everyevent/shared";
import { Alert, Button, SelectField } from "@/components/ui";
import { ColourField } from "@/components/ui/colour-field";
import { brandOf } from "@/lib/brand";
import { cn } from "@/lib/cn";

export function BrandKitForm({ initial, canEdit }: { initial: BrandKit; canEdit: boolean }) {
  const router = useRouter();
  const [kit, setKit] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const valid = brandKitSchema.safeParse(kit).success;
  const contrast = valid ? readableOn(kit.main) : null;
  const brand = brandOf({ mode: "brand-kit", ...kit });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return setNotice({ tone: "error", text: "Use colours like #0f5c5c." });
    setBusy(true);
    const r = await fetch("/api/organisation/brand-kit", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(kit) }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setNotice({ tone: "success", text: "Brand kit saved. Choose “My brand kit” on an event to use it." });
      router.refresh();
    } else setNotice({ tone: "error", text: "We could not save. Try again." });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form noValidate onSubmit={save} className="flex flex-col gap-4">
        {notice ? <Alert tone={notice.tone} title={notice.text} /> : null}
        <ColourField label="Main colour" hint="Buttons, headings and the ticket header." value={kit.main} onChange={(main) => setKit({ ...kit, main })} />
        <ColourField label="Accent colour" hint="Highlights and the ticket stripe." value={kit.accent} onChange={(accent) => setKit({ ...kit, accent })} />
        {contrast ? (
          <p className={cn("rounded-md px-4 py-3 text-small", contrast.ratio >= 4.5 ? "bg-checked-in-soft text-checked-in" : "bg-warning-soft text-warning")}>
            <strong>{contrast.ratio >= 4.5 ? "Easy to read." : "Hard to read."}</strong> {contrast.text === "#ffffff" ? "White" : "Dark"} text on your main colour has a contrast of {contrast.ratio.toFixed(1)} to 1.
          </p>
        ) : null}
        <SelectField label="Heading font" value={kit.headingFont} onChange={(e) => setKit({ ...kit, headingFont: e.target.value as BrandKit["headingFont"] })}>
          {HEADING_FONTS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </SelectField>
        {canEdit ? (
          <Button type="submit" size="lg" loading={busy} className="self-start">
            Save brand kit
          </Button>
        ) : (
          <p className="text-small text-ink-muted">Only owners and admins can change the brand kit.</p>
        )}
      </form>
      <div style={valid ? brand.style : undefined} aria-label="Preview" className="flex flex-col gap-3 self-start rounded-lg border border-line bg-card p-6">
        <span className="text-label text-ink-muted uppercase">Preview</span>
        <div className="h-2 rounded-pill" style={{ background: valid ? kit.accent : "#c7db5a" }} />
        <h2 className="text-h2">Youth Convention 2026</h2>
        <p className="text-ink-muted">Hosted by your church. Saturday, 10:00 AM.</p>
        <span className="inline-flex min-h-11 w-fit items-center rounded-md bg-teal px-5 font-semibold text-on-teal">Register now</span>
      </div>
    </div>
  );
}
