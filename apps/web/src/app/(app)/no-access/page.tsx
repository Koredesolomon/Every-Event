import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <StateScreen
      icon={<Lock size={28} aria-hidden="true" />}
      title="Your role can't open this screen"
      actions={
        <>
          <ButtonLink href="/dashboard">Back to the dashboard</ButtonLink>
          <ButtonLink href="/team" variant="secondary">
            See who can change roles
          </ButtonLink>
        </>
      }
    >
      Ask an owner or admin of your organisation if you need access. They can change your role on the Team screen.
    </StateScreen>
  );
}
