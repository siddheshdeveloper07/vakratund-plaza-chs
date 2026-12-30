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

      <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="surface-card p-3 sm:p-4 space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-xl bg-[var(--bg-subtle)]" />
                <div className="h-3.5 w-16 sm:w-24 rounded bg-[var(--bg-subtle)]" />
              </div>
              <div className="hidden sm:block h-5 w-14 rounded-md bg-[var(--bg-subtle)]" />
            </div>
            <div className="space-y-2">
              <div className="h-6 sm:h-7 w-24 sm:w-32 rounded bg-[var(--bg-subtle)]" />
              <div className="h-3 w-full max-w-[140px] sm:max-w-[176px] rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ))}
      </div>

      <div className="surface-card h-72 w-full bg-[var(--bg-card)]" />
    </div>
  );
}
