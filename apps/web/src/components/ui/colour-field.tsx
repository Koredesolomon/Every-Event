"use client";

export function ColourField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-small font-semibold">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label}, colour picker`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="size-12 shrink-0 cursor-pointer rounded-sm border border-line-strong bg-field p-1"
        />
        <input
          aria-label={`${label}, hex code`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="box-border min-h-12 w-full rounded-sm border border-line-strong bg-field px-3 text-body uppercase"
          maxLength={7}
        />
      </div>
      <span className="text-small text-ink-muted">{hint}</span>
    </div>
  );
}
