export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <p aria-hidden className="text-sm font-medium text-muted">
        {label}
      </p>
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden className="card flex items-center gap-3 p-4">
          <span className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-surface-2" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-2/3 animate-pulse rounded bg-surface-2" />
            <span className="block h-3 w-1/3 animate-pulse rounded bg-surface-2" />
          </span>
        </div>
      ))}
    </div>
  );
}
