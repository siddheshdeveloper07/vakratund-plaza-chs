export default function DashboardLoading() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading view">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-[var(--bg-subtle)]" />
          <div className="h-4 w-80 max-w-full rounded-md bg-[var(--bg-subtle)]" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-32 rounded-lg bg-[var(--bg-subtle)]" />
          <div className="h-9 w-28 rounded-lg bg-[var(--bg-subtle)]" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="surface-card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-[var(--bg-subtle)]" />
                <div className="h-3.5 w-24 rounded bg-[var(--bg-subtle)]" />
              </div>
              <div className="h-5 w-14 rounded-md bg-[var(--bg-subtle)]" />
            </div>
            <div className="space-y-2">
              <div className="h-7 w-32 rounded bg-[var(--bg-subtle)]" />
              <div className="h-3 w-44 rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ))}
      </div>

      <div className="surface-card h-72 w-full bg-[var(--bg-card)]" />
    </div>
  );
}
