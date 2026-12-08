"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, ButtonLink } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";

/** Confirms on arrival. It is a POST from the browser, so link scanners that only fetch the page cannot use up the link. */
export function VerifyEmailStatus({ token }: { token: string }) {
  const [state, setState] = useState<{ status: "working" } | { status: "done" } | { status: "failed"; message: string }>({
    status: "working",
  });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void postAuth("verify-email", { token }).then((result) => {
      setState(result.ok ? { status: "done" } : { status: "failed", message: result.message });
    });
  }, [token]);

  if (state.status === "working") return <p role="status" className="text-center text-ink-muted">Confirming your email…</p>;
  if (state.status === "failed") {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="error" title={state.message}>
          Sign in and use the Resend email button on your dashboard.
        </Alert>
        <ButtonLink href="/sign-in" size="xl" fullWidth className="rounded-pill">
          Sign in
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <Alert tone="success" title="Your email is confirmed" />
      <ButtonLink href="/dashboard" size="xl" fullWidth className="rounded-pill">
        Go to my dashboard
      </ButtonLink>
    </div>
  );
}
