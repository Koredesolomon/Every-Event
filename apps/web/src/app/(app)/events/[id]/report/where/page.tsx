import { ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { HierarchyReport } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { BarRow } from "@/components/app/report-parts";
import { ButtonLink, CellPrimary, DataHead, DataRow, DataTable, EmptyState, StatCard } from "@/components/ui";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Where everyone came from" };

const columns = "2fr 1fr 1fr 1fr 1fr";
const levelName = { district: "Districts", zone: "Zones", church: "Churches" } as const;

async function Screen({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ unit?: string }> }) {
  const [{ id }, { unit }] = await Promise.all([params, searchParams]);
  const r = await apiGet<HierarchyReport>(`/events/${id}/report/where${unit ? `?unit=${encodeURIComponent(unit)}` : ""}`);
  if (!r) return <EmptyState title="We could not load this level">It may have been removed.</EmptyState>;
  const base = `/events/${id}/report/where`;
  const focus = r.path.at(-1);
  const down = (rowId: string | null) => (rowId && r.level !== "church" ? `${base}?unit=${rowId}` : undefined);
  const exportHref = `/api/events/${id}/exports/report${unit ? `?unit=${unit}` : ""}`;

  return (
    <>
      <Link href={`/events/${id}/report`} className="flex min-h-11 items-center self-start font-semibold">
        Back to the attendance report
      </Link>
      <PageHeader
        title="Where everyone came from"
        subtitle={`${r.event.title}${focus ? ` · ${focus.name}` : ""}`}
        action={
          <ButtonLink href={exportHref} variant="secondary" icon={<Download size={18} aria-hidden="true" />}>
            Export this level
          </ButtonLink>
        }
      />

      <nav aria-label="Level" className="flex flex-wrap items-center gap-1 text-small">
        <Link href={base} className="font-semibold">
          All districts
        </Link>
        {r.path.map((p, i) => (
          <span key={p.id} className="flex items-center gap-1">
            <ChevronRight size={14} aria-hidden="true" className="text-ink-muted" />
            {i === r.path.length - 1 ? <span aria-current="page" className="font-semibold">{p.name}</span> : <Link href={`${base}?unit=${p.id}`} className="font-semibold">{p.name}</Link>}
          </span>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered" value={r.totals.registered} note={focus ? `in ${focus.name}` : "across everything"} />
        <StatCard label="Checked in" value={r.totals.checkedIn} note={`${r.totals.cameRate}% of registered`} />
        <StatCard label="No-shows" value={r.totals.noShows} note="registered, did not come" />
        <StatCard label={levelName[r.level]} value={r.totals.children} note={focus ? `in this ${focus.kind}` : "in total"} />
      </div>

      {r.rows.length === 0 ? (
        <EmptyState title="Nothing below this level">Add churches under Settings to see them here.</EmptyState>
      ) : (
        <>
          {r.level !== "church" ? (
            <section aria-labelledby="bars" className="flex flex-col gap-1">
              <h2 id="bars" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
                {levelName[r.level]}
                {focus ? ` in ${focus.name}` : ""}
              </h2>
              <p className="text-small text-ink-muted">Pick one to see what is inside it.</p>
              <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
                {r.rows.map((row) => (
                  <BarRow key={row.id ?? row.name} label={row.name} value={row.checkedIn} of={row.registered} note="came" href={down(row.id)} />
                ))}
              </div>
            </section>
          ) : null}

          <DataTable>
            <DataHead columns={columns}>
              <div>{r.level === "district" ? "District" : r.level === "zone" ? "Zone" : "Church"}</div>
              <div>Registered</div>
              <div>Checked in</div>
              <div>No-shows</div>
              <div>Came</div>
            </DataHead>
            {r.rows.map((row) => (
              <DataRow key={row.id ?? row.name} columns={columns}>
                <CellPrimary title={row.name} subtitle={row.kind === "unlisted" ? "Typed their own church" : undefined} />
                <div className="tabular-nums">{row.registered}</div>
                <div className="tabular-nums">{row.checkedIn}</div>
                <div className="tabular-nums">{row.noShows}</div>
                <div className="font-semibold tabular-nums">{row.cameRate}%</div>
              </DataRow>
            ))}
          </DataTable>
          {r.level === "church" && focus ? (
            <Link href={`/events/${id}/registrations?q=${encodeURIComponent(r.path.at(-1)!.name)}`} className="flex min-h-11 items-center self-start font-semibold">
              See people in {r.path.at(-1)!.name}
            </Link>
          ) : null}
        </>
      )}
    </>
  );
}

export default function WherePage(props: PageProps<"/events/[id]/report/where">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <Screen params={props.params} searchParams={props.searchParams as Promise<{ unit?: string }>} />
    </Suspense>
  );
}
