import type { Usual } from '../lib/usuals';
import { categoryEmoji } from '../lib/categories';

export function UsualsBar({ usuals, onAdd }: { usuals: Usual[]; onAdd: (usual: Usual) => void }) {
  if (usuals.length === 0) return null;
  return (
    <section aria-labelledby="usuals-heading" className="mb-5">
      <h2 id="usuals-heading" className="mb-2 px-1 text-sm font-bold text-ink">
        Your usuals <span className="font-medium text-subtle">· tap to add again</span>
      </h2>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {usuals.map((usual) => (
          <li key={usual.name} className="shrink-0">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink shadow-card transition hover:border-brand-400 hover:bg-brand-soft active:scale-95"
              aria-label={`Add ${usual.name} again`}
              onClick={() => onAdd(usual)}
            >
              <span aria-hidden>{categoryEmoji(usual.category)}</span>
              {usual.name}
              <span aria-hidden className="text-brand-ink">
                +
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
