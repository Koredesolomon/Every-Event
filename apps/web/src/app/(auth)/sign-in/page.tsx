import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthShell
      active="sign-in"
      title="Sign in"
      subtitle="Welcome back. Sign in to manage your events."
      below={
        <p className="text-center text-small text-ink-muted">
          Checking people in at the door?{" "}
          <Link href="/check-in" className="font-semibold">
            Open check-in
          </Link>
        </p>
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
