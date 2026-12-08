import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Alert, ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Choose a new password" };

async function Form({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="error" title="This link is not complete">
          Open the link from your email again, or ask for a new one.
        </Alert>
        <ButtonLink href="/forgot-password" size="xl" fullWidth className="rounded-pill">
          Ask for a new link
        </ButtonLink>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage(props: PageProps<"/reset-password">) {
  return (
    <AuthShell active="sign-in" title="New password" subtitle="Choose a password you have not used elsewhere.">
      <Suspense>
        <Form searchParams={props.searchParams as Promise<{ token?: string }>} />
      </Suspense>
    </AuthShell>
  );
}
