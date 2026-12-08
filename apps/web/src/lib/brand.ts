import { readableOn, type Branding } from "@everyevent/shared";
import type { CSSProperties } from "react";

const toRgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = ([r, g, b]: [number, number, number]) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: string, b: string, amount: number) => {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex([x[0] + (y[0] - x[0]) * amount, x[1] + (y[1] - x[1]) * amount, x[2] + (y[2] - x[2]) * amount]);
};

const headingFonts = {
  Fraunces: "var(--font-fraunces), Georgia, serif",
  Lora: "var(--font-lora), Georgia, serif",
  Figtree: "var(--font-figtree), system-ui, sans-serif",
} as const;

export type Brand = { main: string; accent: string; on: string; style: CSSProperties };

/**
 * The organiser's colours and heading font as CSS variables. Anything inside the wrapper that uses the
 * teal tokens (buttons, links, focus rings) then takes the organiser's colour with no extra work.
 * `mainOverride` lets a ticket use its own colour.
 */
export function brandOf(branding: Branding, mainOverride?: string | null): Brand {
  const custom = branding.mode !== "default";
  const main = mainOverride ?? (custom ? branding.main : "#0f5c5c");
  const accent = custom ? branding.accent : "#c7db5a";
  const on = readableOn(main).text;
  const style = {
    "--ee-teal": main,
    "--ee-teal-hover": mix(main, "#000000", 0.25),
    "--ee-teal-soft": mix(main, "#ffffff", 0.85),
    "--ee-on-teal": on,
    "--font-display": custom ? headingFonts[branding.headingFont] : headingFonts.Fraunces,
  } as CSSProperties;
  return { main, accent, on, style };
}
