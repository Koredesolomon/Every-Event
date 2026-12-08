"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH, resetPasswordSchema } from "@everyevent/shared";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";
import { IconField } from "./icon-field";

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const parsed = resetPasswordSchema.safeParse({ token, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    setFormError(null);
    setBusy(true);
    const result = await postAuth("reset-password", parsed.data);
    setBusy(false);
    if (result.ok) setDone(true);
    else {
      setError(result.fieldErrors.password);
      setFormError(result.message);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="success" title="Your password is changed">
          You have been signed out everywhere. Sign in with the new password.
        </Alert>
        <ButtonLink href="/sign-in" size="xl" fullWidth className="rounded-pill">
          Sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? (
        <Alert tone="error" title={formError}>
          <Link href="/forgot-password" className="font-semibold">
            Ask for a new link
          </Link>
        </Alert>
      ) : null}
      <IconField
        icon={Lock}
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={error}
      />
      <Button type="submit" size="xl" fullWidth loading={busy} className="rounded-pill">
        Change password
      </Button>
    </form>
  );
}
