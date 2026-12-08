/** A plain bar chart. The bars stretch to the width of their box; the label tells screen readers what it shows. */
export function RegistrationsChart({ values, label }: { values: number[]; label: string }) {
  const width = 300;
  const height = 96;
  const gap = 4;
  const bar = (width - gap * (values.length - 1)) / values.length;
  const max = Math.max(...values, 1);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className="block h-24 w-full"
    >
      {values.map((v, i) => {
        const h = Math.max(4, (v / max) * (height - 4));
        return <rect key={i} x={i * (bar + gap)} y={height - h} width={bar} height={h} rx={2} fill="var(--ee-teal)" />;
      })}
    </svg>
  );
}
