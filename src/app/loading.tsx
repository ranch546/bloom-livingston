export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-64 rounded-xl bg-black/5" />
      <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-2xl bg-black/5" />)}</div>
      <div className="h-40 rounded-2xl bg-black/5" />
    </div>
  );
}
