"use client";

import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signInSchema } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";
import { IconField } from "./icon-field";

type Errors = Partial<Record<"email" | "password", string>>;

export function SignInForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = { email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") };

    const parsed = signInSchema.safeParse(input);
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
    const result = await postAuth("sign-in", parsed.data);
    if (result.ok) {
      // `next` lets a link (like an invite) bring someone back after signing in. Only same-site paths are followed.
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      return;
    }
    setBusy(false);
    setErrors(result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <Alert tone="error" title={formError} /> : null}
      <IconField icon={Mail} label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
      <IconField
        icon={Lock}
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={errors.password}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link href="/forgot-password" className="flex min-h-11 items-center text-small font-semibold">
          Forgot password?
        </Link>
        <Button type="submit" size="lg" loading={busy} className="rounded-pill px-8">
          Sign in
        </Button>
      </div>
    </form>
  );
}
