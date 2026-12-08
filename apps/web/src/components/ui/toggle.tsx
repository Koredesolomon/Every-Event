"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ToggleProps = {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

/** On/off switch. The state is also written as "On" or "Off", never colour alone. */
export function Toggle({ label, description, checked, onChange, disabled }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <span className="block font-semibold">{label}</span>
        {description ? <span className="block text-small text-ink-muted">{description}</span> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <span aria-hidden="true" className="w-6 text-right text-small font-semibold">
          {checked ? "On" : "Off"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={cn(
            "relative h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            checked ? "bg-teal" : "bg-line-strong",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0.5 size-6 rounded-full bg-white transition-[left]",
              checked ? "left-[22px]" : "left-0.5",
            )}
          />
        </button>
      </div>
    </div>
  );
}
