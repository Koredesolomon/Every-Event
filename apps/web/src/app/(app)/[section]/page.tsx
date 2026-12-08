import { Construction } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/app-shell";
import { ButtonLink, EmptyState } from "@/components/ui";

/** Screens in the sidebar and More list that are designed but not built yet. */
const sections: Record<string, string> = {
  billing: "Plan and billing",
};

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export async function generateMetadata(props: PageProps<"/[section]">): Promise<Metadata> {
  const { section } = await props.params;
  return { title: sections[section] ?? "Not found" };
}

export default async function SectionPage(props: PageProps<"/[section]">) {
  const { section } = await props.params;
  const title = sections[section];
  if (!title) notFound();
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        title="This screen is coming soon"
        icon={<Construction size={28} aria-hidden="true" />}
        action={
          <ButtonLink href="/dashboard" variant="secondary" className="mt-2">
            Back to dashboard
          </ButtonLink>
        }
      >
        It is designed and will be built next.
      </EmptyState>
    </>
  );
}
