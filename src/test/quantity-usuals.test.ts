import { describe, expect, it } from 'vitest';
import { canStepQuantity, stepQuantity } from '../lib/quantity';
import { computeUsuals } from '../lib/usuals';
import type { ActivityEvent, GroceryItem } from '../types/models';

describe('stepQuantity', () => {
  it('steps the leading number and keeps the unit', () => {
    expect(stepQuantity('2', 1)).toBe('3');
    expect(stepQuantity('3 tins', -1)).toBe('2 tins');
    expect(stepQuantity('1 bunch', 1)).toBe('2 bunch');
    expect(stepQuantity('', 1)).toBe('2');
  });

  it('never goes below 1', () => {
    expect(stepQuantity('1', -1)).toBe('1');
    expect(stepQuantity('', -1)).toBe('1');
  });

  it('leaves free text alone', () => {
    expect(canStepQuantity('a few')).toBe(false);
    expect(stepQuantity('a few', 1)).toBe('a few');
    expect(canStepQuantity('500g')).toBe(false);
    expect(canStepQuantity('3 tins')).toBe(true);
    expect(canStepQuantity('12')).toBe(true);
  });
});

const event = (
  itemName: string,
  kind: ActivityEvent['kind'],
  createdAt: string,
  itemId = itemName,
): ActivityEvent => ({
  id: `${itemName}-${kind}-${createdAt}`,
  listId: 'l1',
  itemId,
  itemName,
  itemCategory: 'Dairy',
  kind,
  actorId: 'u1',
  actorName: 'You',
  createdAt,
});

const item = (name: string, checked: boolean, id = name): GroceryItem => ({
  id,
  listId: 'l1',
  name,
  quantity: '1',
  note: '',
  category: 'Other',
  checked,
  addedBy: 'u1',
  addedByName: 'You',
  checkedBy: null,
  checkedByName: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-05T00:00:00Z',
});

describe('computeUsuals', () => {
  it('ranks ticked items by how often, then how recently, you bought them', () => {
    const usuals = computeUsuals(
      [
        event('Milk', 'checked', '2026-01-01T00:00:00Z', 'm1'),
        event('milk', 'checked', '2026-01-08T00:00:00Z', 'm2'),
        event('Eggs', 'checked', '2026-01-09T00:00:00Z'),
        event('Bread', 'added', '2026-01-09T00:00:00Z'),
        event('Cheese', 'checked', '2026-01-02T00:00:00Z'),
      ],
      [],
    );
    expect(usuals.map((u) => u.name)).toEqual(['milk', 'Eggs', 'Cheese']);
    expect(usuals[0]?.count).toBe(2);
  });

  it('skips anything already on the list, needed or bought', () => {
    const usuals = computeUsuals(
      [
        event('Eggs', 'checked', '2026-01-09T00:00:00Z'),
        event('Bananas', 'checked', '2026-01-09T00:00:00Z'),
        event('Cheese', 'checked', '2026-01-09T00:00:00Z'),
      ],
      [item('eggs', false), item('Bananas', true)],
    );
    expect(usuals).toEqual([{ name: 'Cheese', category: 'Dairy', count: 1 }]);
  });

  it('limits how many it suggests', () => {
    const events = ['A', 'B', 'C', 'D'].map((n) => event(n, 'checked', '2026-01-01T00:00:00Z'));
    expect(computeUsuals(events, [], 2)).toHaveLength(2);
  });
});
