import type { Metadata } from "next";
import { PublishStep } from "@/components/wizard/steps/publish-step";

export const metadata: Metadata = { title: "Publish" };

export default function Page() {
  return <PublishStep />;
}
