import type { ActivityEvent, Category, GroceryItem } from '../types/models';
import { normalizeName } from './categorize';

export type Usual = { name: string; category: Category; count: number };

/**
 * Things you buy often that aren't on the list right now. Ranked by how many
 * times they were ticked off, then by how recently.
 */
export function computeUsuals(activity: ActivityEvent[], items: GroceryItem[], limit = 8): Usual[] {
  // Anything on the list already, needed or bought, isn't worth suggesting.
  const onList = new Set(items.map((i) => normalizeName(i.name)));
  const tally = new Map<string, Usual & { lastAt: string }>();

  const record = (name: string, category: Category, at: string) => {
    const key = normalizeName(name);
    if (!key || onList.has(key)) return;
    const existing = tally.get(key);
    if (existing) {
      existing.count += 1;
      if (at > existing.lastAt) {
        existing.lastAt = at;
        existing.name = name;
        existing.category = category;
      }
    } else {
      tally.set(key, { name, category, count: 1, lastAt: at });
    }
  };

  for (const event of activity) {
    if (event.kind === 'checked') record(event.itemName, event.itemCategory, event.createdAt);
  }
  return [...tally.values()]
    .sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt))
    .slice(0, limit)
    .map(({ name, category, count }) => ({ name, category, count }));
}
