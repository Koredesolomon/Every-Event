"use client";

import { Lock, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ROLE_LABELS, ROLE_SUMMARY, type InviteInfo } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { IconField } from "./icon-field";

export function AcceptInviteForm({ token, info, signedInAs }: { token: string; info: InviteInfo; signedInAs: string | null }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const wrongAccount = info.hasAccount && signedInAs !== info.email;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setErrors({});
    setFormError(null);
    const response = await fetch(`/api/invites/${token}/accept`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(info.hasAccount ? {} : { name: String(data.get("name") ?? ""), password: String(data.get("password") ?? "") }),
    }).catch(() => null);
    if (response?.ok) {
      router.push(info.role === "checkin" ? "/check-in" : "/dashboard");
      return;
    }
    const body = (await response?.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
    setBusy(false);
    setErrors(body?.fieldErrors ?? {});
    setFormError(body?.message ?? "We could not accept the invite. Try again.");
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-md border border-line bg-surface-100 p-4 text-small">
        <div>
          <strong>{info.invitedBy}</strong> invited you to join <strong>{info.organisation}</strong>.
        </div>
        <div className="mt-2 flex justify-between gap-4 border-t border-line pt-2">
          <span className="text-ink-muted">Your role</span>
          <span className="font-semibold">{ROLE_LABELS[info.role]}</span>
        </div>
        <div className="text-ink-muted">{ROLE_SUMMARY[info.role]}</div>
      </div>

      {formError ? <Alert tone="error" title={formError} /> : null}

      {wrongAccount ? (
        <Alert tone="info" title={`Sign in as ${info.email} to accept`}>
          You already have an EveryEvent account with this address.
          <div className="mt-2">
            <Link href={`/sign-in?next=${encodeURIComponent(`/accept-invite?token=${token}`)}`} className="font-semibold">
              Sign in
            </Link>
          </div>
        </Alert>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          {info.hasAccount ? null : (
            <>
              <p className="text-small text-ink-muted">Create your login for {info.email}.</p>
              <IconField icon={User} label="Your name" name="name" autoComplete="name" error={errors.name} />
              <IconField icon={Lock} label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." error={errors.password} />
            </>
          )}
          <Button type="submit" size="xl" fullWidth loading={busy} className="rounded-pill">
            Accept invite
          </Button>
        </form>
      )}
    </div>
  );
}
