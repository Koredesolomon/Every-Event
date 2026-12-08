import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyEmailStatus } from "@/components/auth/verify-email-status";
import { Alert } from "@/components/ui";

export const metadata: Metadata = { title: "Confirm your email" };

async function Status({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <Alert tone="error" title="This link is not complete">Open the link from your email again.</Alert>;
  return <VerifyEmailStatus token={token} />;
}

export default function VerifyEmailPage(props: PageProps<"/verify-email">) {
  return (
    <AuthShell active="sign-in" title="Confirm your email" subtitle="One moment while we check your link.">
      <Suspense>
        <Status searchParams={props.searchParams as Promise<{ token?: string }>} />
      </Suspense>
    </AuthShell>
  );
}
