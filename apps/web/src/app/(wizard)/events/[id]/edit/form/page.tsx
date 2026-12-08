import type { Metadata } from "next";
import { FormStep } from "@/components/wizard/steps/form-step";

export const metadata: Metadata = { title: "Registration form" };

export default function Page() {
  return <FormStep />;
}
