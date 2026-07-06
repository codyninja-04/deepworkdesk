// A single headline figure with an optional sub line. Kept dumb and server
// renderable so pages can line several up without any client cost.
export default function StatCard({
  label,
  value,
  sub,
  subClassName,
}: {
  label: string;
  value: string;
  sub?: string;
  subClassName?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="tabular mt-2 text-2xl font-semibold text-ink">{value}</p>
      {sub && (
        <p className={`mt-1 text-sm ${subClassName ?? 'text-muted'}`}>{sub}</p>
      )}
    </div>
  );
}
