import { useState } from 'react';
import { CATEGORIES, type Category } from '../types/models';
import { CATEGORY_META } from '../lib/categories';
import { categorize } from '../lib/categorize';
import { Icon } from './Icon';

export type NewItemInput = {
  name: string;
  quantity: string;
  note: string;
  category: Category;
};

export function AddItemForm({ onAdd }: { onAdd: (input: NewItemInput) => Promise<void> | void }) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  // null means "use the auto guess"; picking from the select overrides it.
  const [manualCategory, setManualCategory] = useState<Category | null>(null);
  const [showNote, setShowNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guessed = categorize(name);
  const category = manualCategory ?? guessed;
  const isAuto = manualCategory === null && name.trim() !== '' && guessed !== 'Other';

  const reset = () => {
    setName('');
    setQuantity('1');
    setNote('');
    setManualCategory(null);
    setShowNote(false);
  };

  return (
    <form
      aria-labelledby="add-item-heading"
      className="space-y-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setError(null);
        try {
          await onAdd({ name, quantity, note, category });
          reset();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not add item');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 id="add-item-heading" className="sr-only">
        Add an item
      </h2>
      <div className="flex gap-2">
        <label htmlFor="new-item-name" className="sr-only">
          Name
        </label>
        <input
          id="new-item-name"
          className="field flex-1"
          placeholder="Add milk, eggs, bread…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoComplete="off"
          enterKeyHint="done"
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="btn-primary w-12 px-0 sm:w-auto sm:px-4"
          aria-label="Add to list"
        >
          <Icon name="plus" className="h-6 w-6" />
          <span className="hidden sm:inline">{busy ? 'Adding…' : 'Add'}</span>
        </button>
      </div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <label htmlFor="new-item-cat" className="label">
              Category
            </label>
            {isAuto ? (
              <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink">
                <Icon name="sparkle" className="h-3 w-3" />
                Auto
              </span>
            ) : null}
          </div>
          <select
            id="new-item-cat"
            className="field min-h-11 text-sm"
            value={category}
            onChange={(e) => setManualCategory(e.target.value as Category)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].emoji} {c}
              </option>
            ))}
          </select>
        </div>
        <div className="w-24 shrink-0">
          <label htmlFor="new-item-qty" className="label">
            Qty
          </label>
          <input
            id="new-item-qty"
            className="field min-h-11 text-sm"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            inputMode="text"
          />
        </div>
        <button
          type="button"
          className="btn-ghost min-h-11 shrink-0 px-3"
          aria-expanded={showNote}
          aria-controls="new-item-note-wrap"
          onClick={() => setShowNote((v) => !v)}
        >
          {showNote ? 'Hide note' : '+ Note'}
        </button>
      </div>
      {showNote ? (
        <div id="new-item-note-wrap" className="animate-slide-up">
          <label htmlFor="new-item-note" className="label">
            Note
          </label>
          <input
            id="new-item-note"
            className="field min-h-11 text-sm"
            placeholder="Optional, e.g. the barista one"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      ) : null}
      {error ? (
        <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
