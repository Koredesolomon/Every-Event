"use client";

import { TriangleAlert } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function RootError({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateScreen
      full
      tone="error"
      icon={<TriangleAlert size={28} aria-hidden="true" />}
      title="Something went wrong on our side"
      actions={
        <>
          <Button onClick={reset}>Try again</Button>
          <ButtonLink href="/" variant="secondary">
            Go to the home page
          </ButtonLink>
        </>
      }
    >
      Nothing you did caused this. Please try again in a moment. Your registrations and tickets are safe.
    </StateScreen>
  );
}
