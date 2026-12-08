import type { Metadata } from "next";
import { RegistrationStep } from "@/components/wizard/steps/registration-step";

export const metadata: Metadata = { title: "Registration" };

export default function Page() {
  return <RegistrationStep />;
}
