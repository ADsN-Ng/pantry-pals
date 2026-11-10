export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const finished = total > 0 && done === total;
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-baseline justify-between text-xs font-semibold">
        <span id="progress-label" className="text-muted">
          {finished ? 'All done! 🎉' : `${done} of ${total} ticked`}
        </span>
        <span className="text-subtle">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby="progress-label"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} ticked`}
        className="h-2.5 overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
