export function StatCell({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-base p-5">
      <div className="text-xl font-bold text-bright">{value}</div>
      <div className="text-xs text-muted mt-1">{label}</div>
    </div>
  );
}
