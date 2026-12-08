"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { findTicketSchema } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { IconField } from "@/components/auth/icon-field";
import { postJson } from "@/lib/auth-client";

export function FindTicketForm() {
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = findTicketSchema.safeParse({ email: String(new FormData(event.currentTarget).get("email") ?? "") });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined);
    setFormError(null);
    setBusy(true);
    const result = await postJson("public/find-ticket", parsed.data);
    setBusy(false);
    if (result.ok) setSentTo(parsed.data.email);
    else setFormError(result.message);
  }

  if (sentTo) {
    return (
      <Alert tone="success" title="Check your email">
        If {sentTo} was used to register, we have sent your ticket links. It can take a minute. Look in spam too.
      </Alert>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <Alert tone="error" title={formError} /> : null}
      <IconField icon={Mail} label="Email you registered with" name="email" type="email" autoComplete="email" error={error} />
      <Button type="submit" size="xl" fullWidth loading={busy}>
        Send me my ticket
      </Button>
    </form>
  );
}
