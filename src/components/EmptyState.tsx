import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  action,
  emoji = '🧺',
}: {
  title: string;
  description: string;
  action?: ReactNode;
  emoji?: string;
}) {
  return (
    <div className="animate-pop-in rounded-3xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center">
      <p aria-hidden className="text-4xl">
        {emoji}
      </p>
      <p className="mt-3 text-base font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
