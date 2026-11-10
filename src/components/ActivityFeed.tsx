import type { ActivityEvent, ActivityKind } from '../types/models';
import { relativeTime } from '../lib/format';
import { categoryEmoji } from '../lib/categories';

const VERB: Record<ActivityKind, string> = {
  added: 'added',
  checked: 'ticked off',
  unchecked: 'put back',
  removed: 'removed',
};

const BADGE: Record<ActivityKind, string> = {
  added: 'bg-brand-soft text-brand-ink',
  checked: 'bg-brand-600 text-white',
  unchecked: 'bg-surface-2 text-muted',
  removed: 'bg-danger-soft text-danger',
};

const SYMBOL: Record<ActivityKind, string> = {
  added: '+',
  checked: '✓',
  unchecked: '↺',
  removed: '−',
};

export function ActivityFeed({
  events,
  unavailable,
}: {
  events: ActivityEvent[];
  unavailable?: string | null;
}) {
  if (unavailable) {
    return (
      <p className="card p-4 text-sm text-muted" role="note">
        {unavailable}
      </p>
    );
  }
  if (events.length === 0) {
    return (
      <p className="card p-6 text-center text-sm text-muted">
        Nothing yet. Adds, ticks and removals will show up here.
      </p>
    );
  }
  return (
    <ol className="card divide-y divide-line" aria-label="Recent activity">
      {events.map((event) => (
        <li key={event.id} className="flex animate-pop-in items-center gap-3 px-4 py-3">
          <span
            aria-hidden
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold ${BADGE[event.kind]}`}
          >
            {SYMBOL[event.kind]}
          </span>
          <p className="min-w-0 flex-1 text-sm text-ink">
            <span className="font-bold">{event.actorName}</span> {VERB[event.kind]}{' '}
            <span className="font-semibold">
              <span aria-hidden>{categoryEmoji(event.itemCategory)} </span>
              {event.itemName}
            </span>
          </p>
          <time dateTime={event.createdAt} className="shrink-0 text-xs text-subtle">
            {relativeTime(event.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}
