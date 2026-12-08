"use client";

import { useState, type FormEvent } from "react";
import { contactSchema } from "@everyevent/shared";
import { Alert, Button, TextAreaField, TextField } from "@/components/ui";
import { postJson } from "@/lib/auth-client";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

export function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = contactSchema.safeParse({
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as keyof Errors] ??= issue.message;
      setErrors(next);
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    const result = await postJson("contact", parsed.data);
    setBusy(false);
    if (result.ok) setSent(true);
    else {
      setErrors(result.fieldErrors);
      setFormError(result.message);
    }
  }

  if (sent) {
    return (
      <Alert tone="success" title="Thank you, your message is on its way">
        We read every message and usually reply within two working days.
      </Alert>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <Alert tone="error" title={formError} /> : null}
      <TextField label="Your name" name="name" autoComplete="name" error={errors.name} />
      <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
      <TextAreaField label="How can we help?" name="message" rows={6} error={errors.message} />
      <Button type="submit" size="xl" loading={busy} className="self-start px-10">
        Send message
      </Button>
    </form>
  );
}
