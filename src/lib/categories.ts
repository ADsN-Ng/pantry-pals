import type { Category } from '../types/models';

type CategoryMeta = { emoji: string; label: string; hint: string };

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  Produce: { emoji: '🥦', label: 'Fruit & veg', hint: 'Fresh fruit, veg and herbs' },
  Dairy: { emoji: '🧀', label: 'Dairy & eggs', hint: 'Milk, cheese, yoghurt and eggs' },
  Bakery: { emoji: '🥖', label: 'Bakery', hint: 'Bread, wraps and baked treats' },
  Meat: { emoji: '🥩', label: 'Meat & seafood', hint: 'Meat, poultry, fish and deli' },
  Pantry: { emoji: '🥫', label: 'Pantry', hint: 'Tins, sauces, grains and snacks' },
  Frozen: { emoji: '🧊', label: 'Frozen', hint: 'Freezer aisle' },
  Drinks: { emoji: '🧃', label: 'Drinks', hint: 'Juice, soft drink, coffee and tea' },
  Household: { emoji: '🧻', label: 'Household', hint: 'Cleaning, toiletries and paper goods' },
  Other: { emoji: '🛍️', label: 'Other', hint: 'Everything else' },
};

export function categoryEmoji(category: Category): string {
  return CATEGORY_META[category].emoji;
}
