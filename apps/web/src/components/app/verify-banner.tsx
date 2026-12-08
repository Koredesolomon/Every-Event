"use client";

import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { postAuth } from "@/lib/auth-client";

export function VerifyBanner({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");

  async function resend() {
    setState("busy");
    await postAuth("resend-verification", {});
    setState("sent");
  }

  return (
    <Alert tone="warning" title="Confirm your email" className="self-stretch">
      We sent a link to {email}. Until you confirm it, we cannot reach you if you forget your password.
      <div className="mt-2">
        {state === "sent" ? (
          <span>Sent. If it does not arrive in a minute, check your spam folder.</span>
        ) : (
          <Button variant="secondary" loading={state === "busy"} onClick={resend}>
            Resend email
          </Button>
        )}
      </div>
    </Alert>
  );
}
