import { Link } from 'react-router-dom';
import type { GroceryList } from '../types/models';
import { relativeTime } from '../lib/format';
import { Icon } from './Icon';

const TINTS = ['🥑', '🍋', '🥕', '🍓', '🫐', '🥐', '🧀', '🍅'];

function emojiFor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length] ?? '🧺';
}

export function ListCard({
  list,
  onRename,
  onDelete,
}: {
  list: GroceryList;
  onRename: (list: GroceryList) => void;
  onDelete: (list: GroceryList) => void;
}) {
  return (
    <article className="card group animate-pop-in p-4 transition hover:-translate-y-0.5 hover:border-brand-300">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-2xl"
        >
          {emojiFor(list.id)}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            to={`/lists/${list.id}`}
            className="block truncate text-base font-bold text-ink no-underline group-hover:text-brand-ink"
          >
            {list.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-subtle">
            <Icon name="clock" className="h-3.5 w-3.5" />
            Updated {relativeTime(list.updatedAt)}
          </p>
        </div>
        <div className="flex shrink-0">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink"
            onClick={() => onRename(list)}
            aria-label={`Rename ${list.name}`}
          >
            <Icon name="pencil" />
          </button>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger"
            onClick={() => onDelete(list)}
            aria-label={`Delete ${list.name}`}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
      <Link to={`/lists/${list.id}`} className="btn-secondary mt-3 w-full">
        Open list
        <Icon name="chevron" className="h-4 w-4" />
      </Link>
    </article>
  );
}
