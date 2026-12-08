"use client";

import { TriangleAlert } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateScreen
      tone="error"
      icon={<TriangleAlert size={28} aria-hidden="true" />}
      title="This screen could not load"
      actions={
        <>
          <Button onClick={reset}>Try again</Button>
          <ButtonLink href="/dashboard" variant="secondary">
            Back to the dashboard
          </ButtonLink>
        </>
      }
    >
      We could not reach the server. Check your connection and try again. Nothing was lost.
    </StateScreen>
  );
}
