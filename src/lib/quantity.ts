const LEADING_NUMBER = /^(\d+)(.*)$/s;

/**
 * True for a whole number on its own or followed by a word, e.g. "2" or
 * "3 tins". Weights like "500g" are left alone, since +1 gram isn't useful.
 */
export function canStepQuantity(quantity: string): boolean {
  const trimmed = quantity.trim();
  return trimmed === '' || /^\d+(\s+\D.*)?$/s.test(trimmed);
}

/** "2 tins" + 1 -> "3 tins". Never goes below 1. Leaves free text alone. */
export function stepQuantity(quantity: string, delta: number): string {
  const trimmed = quantity.trim();
  if (trimmed === '') return String(Math.max(1, 1 + delta));
  const match = LEADING_NUMBER.exec(trimmed);
  if (!match) return quantity;
  const next = Math.max(1, Number(match[1]) + delta);
  return `${next}${match[2]}`;
}
