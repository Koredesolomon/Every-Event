import type { CSSProperties, ComponentProps } from "react";
import { cn } from "@/lib/cn";

/*
 * Grid-based table. Pass the same `columns` (a CSS grid-template-columns value) to the
 * header and every row. Below md each row stacks into a card and the header hides.
 *
 *   <DataTable>
 *     <DataHead columns="2fr 1.4fr 1fr 1fr"><div>Person</div>...</DataHead>
 *     <DataRow columns="2fr 1.4fr 1fr 1fr">...</DataRow>
 *   </DataTable>
 */

export function DataTable({ className, ...props }: ComponentProps<"div">) {
  return <div role="table" className={cn("overflow-hidden rounded-md border border-line bg-card", className)} {...props} />;
}

type RowProps = ComponentProps<"div"> & { columns: string };

const cols = (columns: string) => ({ "--cols": columns }) as CSSProperties;

export function DataHead({ columns, className, style, ...props }: RowProps) {
  return (
    <div
      role="row"
      style={{ ...cols(columns), ...style }}
      className={cn(
        "hidden gap-4 bg-surface-200 px-4 py-2.5 text-small font-semibold md:grid md:[grid-template-columns:var(--cols)]",
        className,
      )}
      {...props}
    />
  );
}

export function DataRow({ columns, className, style, ...props }: RowProps) {
  return (
    <div
      role="row"
      style={{ ...cols(columns), ...style }}
      className={cn(
        "grid min-h-14 gap-1 border-t border-line px-4 py-3 first:border-t-0 md:items-center md:gap-4 md:[grid-template-columns:var(--cols)]",
        className,
      )}
      {...props}
    />
  );
}

/** A name with a muted line under it (email, church). */
export function CellPrimary({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate font-semibold" title={title}>
        {title}
      </div>
      {subtitle ? (
        <div className="truncate text-small text-ink-muted" title={subtitle}>
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}
