import type { Metadata } from "next";
import { TypeStep } from "@/components/wizard/steps/type-step";

export const metadata: Metadata = { title: "Event type" };

export default function Page() {
  return <TypeStep />;
}
