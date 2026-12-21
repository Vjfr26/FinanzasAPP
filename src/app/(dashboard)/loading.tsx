export default function Loading() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-6">
      <div className="h-8 w-56 rounded-lg bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 rounded-xl bg-muted" />)}</div>
      <div className="h-72 rounded-xl bg-muted" />
    </div>
  );
}
