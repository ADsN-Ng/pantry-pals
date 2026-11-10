import { useState } from 'react';
import type { GroceryItem } from '../types/models';
import { CATEGORIES } from '../types/models';
import { CATEGORY_META } from '../lib/categories';
import { Icon } from './Icon';

export type ItemPatch = {
  name: string;
  quantity: string;
  note: string;
  category: GroceryItem['category'];
};

export function ItemRow({
  item,
  onToggle,
  onDelete,
  onSave,
}: {
  item: GroceryItem;
  onToggle: (item: GroceryItem) => void;
  onDelete: (item: GroceryItem) => void;
  onSave: (item: GroceryItem, patch: ItemPatch) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(item.quantity);
  const [note, setNote] = useState(item.note);
  const [category, setCategory] = useState(item.category);

  if (editing) {
    return (
      <li className="card animate-pop-in border-brand-300 p-4">
        <form
          className="space-y-3"
          aria-label={`Edit ${item.name}`}
          onSubmit={(event) => {
            event.preventDefault();
            onSave(item, { name, quantity, note, category });
            setEditing(false);
          }}
        >
          <div>
            <label htmlFor={`name-${item.id}`} className="label">
              Item
            </label>
            <input
              id={`name-${item.id}`}
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`qty-${item.id}`} className="label">
                Qty
              </label>
              <input
                id={`qty-${item.id}`}
                className="field"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`cat-${item.id}`} className="label">
                Category
              </label>
              <select
                id={`cat-${item.id}`}
                className="field"
                value={category}
                onChange={(e) => setCategory(e.target.value as GroceryItem['category'])}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].emoji} {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`note-${item.id}`} className="label">
              Note
            </label>
            <input
              id={`note-${item.id}`}
              className="field"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1">
              Save
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setName(item.name);
                setQuantity(item.quantity);
                setNote(item.note);
                setCategory(item.category);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`card flex animate-pop-in items-center gap-3 p-3 transition ${
        item.checked ? 'bg-surface-2 shadow-none' : ''
      }`}
    >
      <button
        type="button"
        aria-label={item.checked ? `Mark ${item.name} as needed` : `Tick off ${item.name}`}
        aria-pressed={item.checked}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
          item.checked
            ? 'border-brand-600 bg-brand-600 text-white'
            : 'border-line bg-surface text-transparent hover:border-brand-500 hover:text-brand-300'
        }`}
        onClick={() => onToggle(item)}
      >
        <Icon name="check" className="h-6 w-6" strokeWidth={3} />
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={`flex items-baseline gap-2 text-base font-semibold ${
            item.checked ? 'text-subtle line-through decoration-2' : 'text-ink'
          }`}
        >
          <span className="truncate">{item.name}</span>
          {item.quantity && item.quantity !== '1' ? (
            <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-muted no-underline">
              × {item.quantity}
            </span>
          ) : null}
        </p>
        {item.note ? <p className="mt-0.5 truncate text-sm text-muted">{item.note}</p> : null}
        <p className="mt-0.5 truncate text-xs text-subtle">
          Added by {item.addedByName}
          {item.checked && item.checkedByName ? ` · bought by ${item.checkedByName}` : ''}
        </p>
      </div>
      <div className="flex shrink-0">
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-subtle hover:bg-surface-2 hover:text-ink"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${item.name}`}
        >
          <Icon name="pencil" />
        </button>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-subtle hover:bg-danger-soft hover:text-danger"
          onClick={() => onDelete(item)}
          aria-label={`Delete ${item.name}`}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}
