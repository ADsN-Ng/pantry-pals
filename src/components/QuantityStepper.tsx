import { stepQuantity } from '../lib/quantity';
import { Icon } from './Icon';

export function QuantityStepper({
  value,
  onChange,
  itemName,
  size = 'md',
  inputId,
}: {
  value: string;
  onChange: (next: string) => void;
  itemName?: string;
  size?: 'sm' | 'md';
  /** When set, the value is an editable input with this id. */
  inputId?: string;
}) {
  const box = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const what = itemName ? ` of ${itemName}` : '';
  const atMin = /^1(\D|$)/.test(value.trim()) || value.trim() === '';
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-surface">
      <button
        type="button"
        className={`${box} inline-flex items-center justify-center rounded-l-xl text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40`}
        aria-label={`Fewer${what}`}
        disabled={atMin}
        onClick={() => onChange(stepQuantity(value, -1))}
      >
        <Icon name="minus" className="h-4 w-4" />
      </button>
      {inputId ? (
        <input
          id={inputId}
          className="h-11 w-12 min-w-0 border-x border-line bg-transparent text-center text-sm font-bold text-ink outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <span
          className="min-w-8 px-1.5 text-center text-sm font-bold whitespace-nowrap text-ink"
          aria-live="polite"
          aria-label={`Quantity${what}: ${value}`}
        >
          {value}
        </span>
      )}
      <button
        type="button"
        className={`${box} inline-flex items-center justify-center rounded-r-xl text-muted hover:bg-surface-2 hover:text-ink`}
        aria-label={`More${what}`}
        onClick={() => onChange(stepQuantity(value, 1))}
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}
