import type { Metadata } from "next";
import { Suspense } from "react";
import type { InviteInfo } from "@everyevent/shared";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { Alert, ButtonLink } from "@/components/ui";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Accept invite" };

const API = process.env.API_URL ?? "http://localhost:4000";

async function Invite({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <Alert tone="error" title="This link is not complete">Open the link from your email again.</Alert>;
  const response = await fetch(`${API}/invites/${encodeURIComponent(token)}`, { cache: "no-store" });
  if (!response.ok) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error" title="This invite has expired or was already used">
          Ask the person who invited you to send a new one.
        </Alert>
        <ButtonLink href="/sign-in" variant="secondary" fullWidth>
          Go to sign in
        </ButtonLink>
      </div>
    );
  }
  const info = (await response.json()) as InviteInfo;
  const user = await getSessionUser();
  return <AcceptInviteForm token={token} info={info} signedInAs={user?.email ?? null} />;
}

export default function AcceptInvitePage(props: PageProps<"/accept-invite">) {
  return (
    <AuthShell active="sign-in" title="You're invited" subtitle="Join your team on EveryEvent.">
      <Suspense fallback={<p className="text-center text-ink-muted">Checking your invite…</p>}>
        <Invite searchParams={props.searchParams as Promise<{ token?: string }>} />
      </Suspense>
    </AuthShell>
  );
}
