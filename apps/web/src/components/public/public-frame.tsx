import Image from "next/image";
import type { ReactNode } from "react";
import type { Brand } from "@/lib/brand";

/** The organiser's colours around a public page. Content inside picks them up through the teal tokens. */
export function BrandScope({ brand, children }: { brand: Brand; children: ReactNode }) {
  return (
    <div style={brand.style} className="flex min-h-dvh flex-1 flex-col">
      {children}
    </div>
  );
}

export function Initials({ name, brand, size = "md" }: { name: string; brand: Brand; size?: "md" | "lg" }) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "EE";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-white font-semibold ${size === "lg" ? "size-14 text-[18px]" : "size-9 text-label"}`}
      style={{ color: brand.main }}
    >
      {letters}
    </span>
  );
}

/** Coloured band at the top: the church, over an accent stripe. */
export function HostBand({ host, brand, tall = true }: { host: string; brand: Brand; tall?: boolean }) {
  return (
    <div
      className={`relative flex items-end px-page ${tall ? "min-h-[180px] py-6" : "min-h-[96px] py-4"}`}
      style={{ background: brand.main, color: brand.on }}
    >
      <div className="flex items-center gap-3 text-[18px] leading-6 font-semibold">
        <Initials name={host} brand={brand} size="lg" />
        {host}
      </div>
      <span className="absolute inset-x-0 bottom-0 h-2" style={{ background: brand.accent }} />
    </div>
  );
}

export function PoweredBy() {
  return (
    <div className="flex items-center justify-center gap-2 py-6 text-small text-ink-muted">
      <span>Powered by</span>
      <Image src="/logo.png" alt="EveryEvent" width={88} height={20} className="h-5 w-auto" />
    </div>
  );
}
