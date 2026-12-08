"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

/** The avatar button and its small menu. Closes on Escape and on a click anywhere else. */
export function AccountMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => {});
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={`Account: ${name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 items-center justify-center rounded-full bg-teal text-small font-semibold text-on-teal"
      >
        {initials(name)}
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-2 flex w-64 flex-col gap-1 rounded-md border border-line bg-card p-2 shadow-[0_8px_24px_rgba(15,31,31,0.12)]"
        >
          <div className="px-3 py-2">
            <div className="truncate font-semibold">{name}</div>
            <div className="truncate text-small text-ink-muted">{email}</div>
          </div>
          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={signOut}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 text-left font-semibold hover:bg-surface-200"
          >
            <LogOut size={18} aria-hidden="true" />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
