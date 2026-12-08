import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Start free" };

export default function SignUpPage() {
  return (
    <AuthShell
      active="sign-up"
      title="Start free"
      subtitle="Create your account, then set up your first event. No card needed."
    >
      <SignUpForm />
    </AuthShell>
  );
}
