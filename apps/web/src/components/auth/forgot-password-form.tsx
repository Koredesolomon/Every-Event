"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { forgotPasswordSchema } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";
import { IconField } from "./icon-field";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email: String(new FormData(event.currentTarget).get("email") ?? "") });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    setFormError(null);
    setBusy(true);
    const result = await postAuth("forgot-password", parsed.data);
    setBusy(false);
    if (result.ok) setSentTo(parsed.data.email);
    else setFormError(result.message);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="success" title="Check your email">
          If there is an account for {sentTo}, we have sent a link to choose a new password. It works for 1 hour.
        </Alert>
        <Link href="/sign-in" className="flex min-h-11 items-center justify-center font-semibold">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <Alert tone="error" title={formError} /> : null}
      <IconField icon={Mail} label="Email" name="email" type="email" autoComplete="email" error={error} />
      <Button type="submit" size="xl" fullWidth loading={busy} className="rounded-pill">
        Send reset link
      </Button>
      <Link href="/sign-in" className="flex min-h-11 items-center justify-center font-semibold">
        Back to sign in
      </Link>
    </form>
  );
}
