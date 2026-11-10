import { useState } from 'react';
import type { GroceryItem } from '../types/models';
import { CATEGORIES } from '../types/models';
import { CATEGORY_META } from '../lib/categories';
import { Icon } from './Icon';
import { useSwipe } from '../hooks/useSwipe';
import { canStepQuantity } from '../lib/quantity';
import { QuantityStepper } from './QuantityStepper';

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
  onQuantity,
}: {
  item: GroceryItem;
  onToggle: (item: GroceryItem) => void;
  onDelete: (item: GroceryItem) => void;
  onSave: (item: GroceryItem, patch: ItemPatch) => void;
  onQuantity?: (item: GroceryItem, quantity: string) => void;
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
    <SwipeableItem
      item={item}
      onToggle={onToggle}
      onDelete={onDelete}
      onEdit={() => setEditing(true)}
      onQuantity={onQuantity}
    />
  );
}

function SwipeableItem({
  item,
  onToggle,
  onDelete,
  onEdit,
  onQuantity,
}: {
  item: GroceryItem;
  onToggle: (item: GroceryItem) => void;
  onDelete: (item: GroceryItem) => void;
  onEdit: () => void;
  onQuantity?: (item: GroceryItem, quantity: string) => void;
}) {
  const showStepper = Boolean(onQuantity) && !item.checked && canStepQuantity(item.quantity);
  const { handlers, offset, dragging, armed } = useSwipe({
    onSwipeRight: () => onToggle(item),
    onSwipeLeft: () => onDelete(item),
  });

  return (
    <li className="relative animate-pop-in overflow-hidden rounded-2xl">
      <div
        aria-hidden
        className={`absolute inset-0 flex items-center justify-between rounded-2xl px-5 text-sm font-bold text-white transition-colors ${
          offset > 0
            ? armed
              ? 'bg-brand-600'
              : 'bg-brand-400'
            : offset < 0
              ? armed
                ? 'bg-danger'
                : 'bg-danger/70'
              : 'bg-transparent'
        }`}
      >
        <span className={`flex items-center gap-2 ${offset > 0 ? '' : 'invisible'}`}>
          <Icon name={item.checked ? 'undo' : 'check'} />
          {item.checked ? 'Need it' : 'Got it'}
        </span>
        <span className={`flex items-center gap-2 ${offset < 0 ? '' : 'invisible'}`}>
          Remove
          <Icon name="trash" />
        </span>
      </div>
      <div
        {...handlers}
        data-testid={`item-${item.id}`}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined, touchAction: 'pan-y' }}
        className={`card relative flex select-none items-center gap-3 p-3 ${
          dragging ? '' : 'transition-transform duration-200'
        } ${item.checked ? 'bg-surface-2 shadow-none' : ''}`}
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
            {!showStepper && item.quantity && item.quantity !== '1' ? (
              <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-muted no-underline">
                × {item.quantity}
              </span>
            ) : null}
          </p>
          {item.note ? <p className="mt-0.5 truncate text-sm text-muted">{item.note}</p> : null}
          <div className="mt-1 flex items-center gap-2">
            {showStepper ? (
              <QuantityStepper
                size="sm"
                value={item.quantity || '1'}
                itemName={item.name}
                onChange={(next) => onQuantity?.(item, next)}
              />
            ) : null}
            <p className="min-w-0 truncate text-xs text-subtle">
              Added by {item.addedByName}
              {item.checked && item.checkedByName ? ` · bought by ${item.checkedByName}` : ''}
            </p>
          </div>
        </div>
        <div className={`flex shrink-0 ${showStepper || item.note ? 'flex-col' : ''}`}>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-subtle hover:bg-surface-2 hover:text-ink"
            onClick={onEdit}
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
      </div>
    </li>
  );
}
