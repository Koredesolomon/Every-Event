import type { Metadata } from "next";
import { DateStep } from "@/components/wizard/steps/date-step";

export const metadata: Metadata = { title: "Date and place" };

export default function Page() {
  return <DateStep />;
}
