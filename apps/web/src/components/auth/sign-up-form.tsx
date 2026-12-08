"use client";

import { Building2, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH, signUpSchema } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";
import { IconField } from "./icon-field";

type Errors = Partial<Record<"name" | "organisation" | "email" | "password" | "terms", string>>;

export function SignUpForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    const input = { name: text("name"), organisation: text("organisation"), email: text("email"), password: text("password") };

    const next: Errors = {};
    const parsed = signUpSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) next[issue.path[0] as keyof Errors] ??= issue.message;
    }
    if (!data.get("terms")) next.terms = "Tick the box to agree before you continue.";
    if (!parsed.success || next.terms) {
      setErrors(next);
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setBusy(true);
    const result = await postAuth("sign-up", parsed.data);
    if (result.ok) {
      router.push("/dashboard");
      return;
    }
    setBusy(false);
    setErrors(result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <Alert tone="error" title={formError} /> : null}
      <IconField icon={User} label="Your name" name="name" autoComplete="name" error={errors.name} />
      <IconField
        icon={Building2}
        label="Church, district or denomination"
        name="organisation"
        autoComplete="organization"
        hint="You can add churches and zones later."
        error={errors.organisation}
      />
      <IconField icon={Mail} label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
      <IconField
        icon={Lock}
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={errors.password}
      />
      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 items-start gap-3 text-small">
          <input
            type="checkbox"
            name="terms"
            aria-invalid={errors.terms ? true : undefined}
            className="m-0 size-6 shrink-0 accent-teal"
          />
          <span className="pt-0.5">
            I agree to the{" "}
            <Link href="/terms" className="font-semibold">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold">
              Privacy notice
            </Link>
            .
          </span>
        </label>
        {errors.terms ? <span className="text-small text-error">{errors.terms}</span> : null}
      </div>
      <Button type="submit" size="xl" fullWidth loading={busy} className="rounded-pill">
        Create account
      </Button>
    </form>
  );
}
