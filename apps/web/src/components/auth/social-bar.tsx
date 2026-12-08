"use client";

import { useState } from "react";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
      <path fill="#4285F4" d="M22.5 12.27c0-.8-.07-1.56-.2-2.3H12v4.35h5.9a5.05 5.05 0 0 1-2.19 3.31v2.75h3.55c2.08-1.92 3.24-4.74 3.24-8.11Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.67l-3.55-2.75c-.98.66-2.24 1.05-3.73 1.05-2.87 0-5.3-1.94-6.17-4.55H2.16v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.83 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.16a11 11 0 0 0 0 9.84l3.67-2.84Z" />
      <path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.16 7.08l3.67 2.84C6.7 7.31 9.13 5.37 12 5.37Z" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path fill="#fff" d="M16.67 15.47 17.2 12h-3.33V9.75c0-.95.47-1.88 1.96-1.88h1.51V4.92S15.97 4.7 14.66 4.7c-2.74 0-4.53 1.66-4.53 4.67V12H7.08v3.47h3.05V24h3.74v-8.53h2.8Z" />
    </svg>
  );
}

const providers = [
  { name: "Google", mark: <GoogleMark /> },
  { name: "Facebook", mark: <FacebookMark /> },
];

/** Bottom strip of the card. Neither provider is connected yet, so a click says so. */
export function SocialBar({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [tried, setTried] = useState<string | null>(null);
  const verb = mode === "sign-in" ? "Sign in" : "Sign up";

  return (
    <div className="mt-auto flex flex-col gap-2 border-t border-line bg-surface-100 px-6 py-4 md:px-10 lg:px-[12%]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="w-full text-small text-ink-muted sm:w-auto">{verb} with</span>
        {providers.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setTried(p.name)}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md px-2 text-small font-semibold hover:bg-surface-200 sm:flex-none"
          >
            {p.mark}
            {p.name}
          </button>
        ))}
      </div>
      <p role="status" className="text-small text-ink-muted empty:hidden">
        {tried ? `${tried} sign-in is not switched on yet.` : null}
      </p>
    </div>
  );
}
