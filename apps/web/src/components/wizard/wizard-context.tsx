"use client";

import type { EventDto, EventPatch } from "@everyevent/shared";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type SaveResult = { ok: true } | { ok: false; message: string; fieldErrors: Record<string, string> };

type Wizard = {
  /** Null on the first step, before the draft exists. */
  event: EventDto | null;
  saving: boolean;
  savedAt: string | null;
  save: (patch: EventPatch) => Promise<SaveResult>;
  setEvent: (event: EventDto) => void;
  /** Type chosen on step 1, before a draft exists. */
  draftType: "free" | "paid";
  setDraftType: (type: "free" | "paid") => void;
  /** Unsaved edits shown in the preview while someone types. */
  live: Partial<EventDto>;
  setLive: (patch: Partial<EventDto>) => void;
};

const Ctx = createContext<Wizard | null>(null);

const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Holds the draft while someone moves between steps. Layouts do not re-render on navigation, so this is the source of truth. */
export function WizardProvider({ initial, initialType = "free", children }: { initial: EventDto | null; initialType?: "free" | "paid"; children: ReactNode }) {
  const [event, setEvent] = useState(initial);
  const [draftType, setDraftType] = useState(initialType);
  const [live, setLiveState] = useState<Partial<EventDto>>({});
  const setLive = useCallback((patch: Partial<EventDto>) => setLiveState((current) => ({ ...current, ...patch })), []);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const save = useCallback(
    async (patch: EventPatch): Promise<SaveResult> => {
      if (!event) return { ok: false, message: "There is no draft yet.", fieldErrors: {} };
      setSaving(true);
      try {
        const response = await fetch(`/api/events/${event.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(patch),
        });
        const body = (await response.json().catch(() => null)) as (EventDto & { message?: string; fieldErrors?: Record<string, string> }) | null;
        if (!response.ok || !body) {
          return { ok: false, message: body?.message ?? "We could not save. Try again.", fieldErrors: body?.fieldErrors ?? {} };
        }
        setEvent(body);
        setLiveState({});
        setSavedAt(clock());
        return { ok: true };
      } catch {
        return { ok: false, message: "We could not reach the server. Your changes are still on this page.", fieldErrors: {} };
      } finally {
        setSaving(false);
      }
    },
    [event],
  );

  return <Ctx.Provider value={{ event, saving, savedAt, save, setEvent, draftType, setDraftType, live, setLive }}>{children}</Ctx.Provider>;
}

export function useWizard(): Wizard {
  const value = useContext(Ctx);
  if (!value) throw new Error("useWizard must be used inside WizardProvider");
  return value;
}
