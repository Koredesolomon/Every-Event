import type { Metadata } from "next";
import { DetailsStep } from "@/components/wizard/steps/details-step";

export const metadata: Metadata = { title: "Event details" };

export default function Page() {
  return <DetailsStep />;
}
