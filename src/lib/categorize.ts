import type { Category } from '../types/models';

/**
 * Guess a supermarket category from an item name, e.g. "2x Bananas" -> Produce.
 *
 * Matching order:
 * 1. Multi-word phrases ("ice cream", "toilet paper"), longest first, so the
 *    phrase beats its parts ("peanut butter" is Pantry, not Dairy).
 * 2. A leading "frozen" always wins ("frozen peas").
 * 3. Single words from the end of the name, because the head noun usually
 *    comes last ("chocolate milk" is milk, "chicken stock" is stock).
 */

// prettier-ignore
const DICTIONARY: Record<Exclude<Category, 'Other'>, string[]> = {
  Produce: [
    'apple', 'banana', 'orange', 'mandarin', 'lemon', 'lime', 'grape', 'pear', 'peach',
    'nectarine', 'plum', 'apricot', 'mango', 'pineapple', 'watermelon', 'rockmelon',
    'honeydew', 'melon', 'kiwi', 'kiwifruit', 'berry', 'strawberry', 'blueberry', 'raspberry',
    'cherry', 'avocado', 'avo', 'tomato', 'potato', 'spud', 'sweet potato', 'kumara', 'onion',
    'spring onion', 'shallot', 'garlic', 'ginger', 'carrot', 'celery', 'cucumber', 'lettuce',
    'cos', 'iceberg', 'spinach', 'baby spinach', 'rocket', 'kale', 'cabbage', 'broccoli',
    'broccolini', 'cauliflower', 'capsicum', 'chilli', 'zucchini', 'eggplant', 'pumpkin',
    'mushroom', 'corn', 'pea', 'snow pea', 'bean', 'green bean', 'asparagus', 'beetroot',
    'radish', 'leek', 'bok choy', 'pak choy', 'choy sum', 'herb', 'basil', 'coriander',
    'parsley', 'mint', 'thyme', 'rosemary', 'dill', 'salad', 'salad mix', 'sprout', 'fig',
    'passionfruit', 'lychee', 'papaya', 'pawpaw', 'fruit', 'veg', 'vegetable', 'veggie',
  ],
  Dairy: [
    'milk', 'oat milk', 'almond milk', 'soy milk', 'longlife milk', 'cheese', 'cheddar',
    'tasty cheese', 'parmesan', 'mozzarella', 'feta', 'haloumi', 'halloumi', 'brie', 'camembert',
    'ricotta', 'cottage cheese', 'cream cheese', 'butter', 'margarine', 'yoghurt', 'yogurt',
    'greek yoghurt', 'cream', 'thickened cream', 'sour cream', 'custard', 'egg', 'dip',
    'hummus', 'tofu',
  ],
  Bakery: [
    'bread', 'loaf', 'sourdough', 'roll', 'bun', 'bagel', 'croissant', 'muffin', 'crumpet',
    'wrap', 'tortilla', 'pita', 'lebanese bread', 'turkish bread', 'baguette', 'scone',
    'lamington', 'cake', 'donut', 'doughnut', 'english muffin', 'hot cross bun', 'pastry',
    'danish', 'brioche', 'focaccia',
  ],
  Meat: [
    'chicken', 'chook', 'beef', 'mince', 'steak', 'lamb', 'pork', 'bacon', 'ham', 'sausage',
    'snag', 'salami', 'prosciutto', 'chorizo', 'turkey', 'veal', 'rib', 'chop', 'cutlet',
    'drumstick', 'thigh', 'breast', 'fillet', 'fish', 'salmon', 'barramundi', 'tuna steak',
    'prawn', 'shrimp', 'calamari', 'squid', 'mussel', 'oyster', 'seafood', 'kangaroo', 'meat',
    'chicken breast', 'chicken thigh', 'pork belly', 'roast',
  ],
  Pantry: [
    'pasta', 'spaghetti', 'penne', 'fusilli', 'lasagne', 'noodle', 'rice', 'flour', 'sugar',
    'salt', 'pepper', 'oil', 'olive oil', 'vinegar', 'soy sauce', 'sauce', 'tomato sauce',
    'bbq sauce', 'pasta sauce', 'passata', 'tinned tomato', 'canned tomato', 'tin', 'can',
    'stock', 'cereal', 'weet-bix', 'weetbix', 'muesli', 'granola', 'oats', 'porridge', 'honey',
    'jam', 'vegemite', 'peanut butter', 'nutella', 'spread', 'biscuit', 'tim tam', 'cracker',
    'chip', 'crisp', 'chocolate', 'lolly', 'snack', 'nut', 'almond', 'cashew', 'lentil',
    'chickpea', 'baked bean', 'tuna', 'spice', 'curry paste', 'stock cube', 'mayo',
    'mayonnaise', 'mustard', 'ketchup', 'gravy', 'baking powder', 'yeast', 'cocoa', 'quinoa',
    'couscous', 'popcorn', 'sultana', 'raisin', 'muesli bar', 'maple syrup',
  ],
  Frozen: [
    'ice cream', 'gelato', 'frozen', 'ice', 'ice block', 'icy pole', 'frozen pea',
    'frozen berry', 'frozen veg', 'fish finger', 'pizza', 'hash brown',
    'dumpling', 'gyoza', 'pie', 'sausage roll', 'frozen meal',
  ],
  Drinks: [
    'water', 'sparkling water', 'mineral water', 'juice', 'orange juice', 'apple juice',
    'soft drink', 'soda', 'coke', 'lemonade', 'cordial', 'ginger beer', 'kombucha', 'coffee',
    'coffee bean', 'coffee pod', 'tea', 'tea bag', 'milo', 'beer', 'wine', 'cider',
    'energy drink', 'sports drink', 'coconut water', 'tonic', 'iced tea',
  ],
  Household: [
    'toilet paper', 'loo roll', 'paper towel', 'tissue', 'napkin', 'serviette', 'bin bag',
    'garbage bag', 'rubbish bag', 'cling wrap', 'glad wrap', 'foil', 'baking paper',
    'dishwashing liquid', 'dish soap', 'dishwasher tablet', 'detergent', 'laundry powder',
    'laundry liquid', 'fabric softener', 'bleach', 'spray', 'cleaner', 'sponge', 'wipe',
    'soap', 'hand wash', 'body wash', 'shampoo', 'conditioner', 'toothpaste', 'toothbrush',
    'floss', 'deodorant', 'razor', 'nappy', 'battery', 'light bulb', 'candle', 'tea towel',
    'glen 20', 'sunscreen', 'pad', 'tampon', 'pet food', 'cat food', 'dog food', 'kitty litter',
  ],
};

type Entry = { term: string; category: Category };

/** Light English singular form, good enough for grocery words. */
export function singular(word: string): string {
  if (word.length <= 3) return word;
  const irregular: Record<string, string> = {
    potatoes: 'potato',
    tomatoes: 'tomato',
    mangoes: 'mango',
    leaves: 'leaf',
    loaves: 'loaf',
    knives: 'knife',
    berries: 'berry',
    cherries: 'cherry',
    oats: 'oats',
    hummus: 'hummus',
    couscous: 'couscous',
    asparagus: 'asparagus',
    molasses: 'molasses',
    lollies: 'lolly',
    nappies: 'nappy',
    tissues: 'tissue',
  };
  if (irregular[word]) return irregular[word];
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('ss') || word.endsWith('us')) return word;
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/** Lowercase, drop quantities and punctuation, and singularise each word. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\d+(\.\d+)?\s*(x|kg|g|ml|l|pk|pack)?\b/g, ' ')
    .replace(/[^a-z\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(' ');
}

const ENTRIES: Entry[] = Object.entries(DICTIONARY).flatMap(([category, terms]) =>
  terms.map((term) => ({ term: normalizeName(term), category: category as Category })),
);

const PHRASES = ENTRIES.filter((e) => e.term.includes(' ')).sort(
  (a, b) => b.term.length - a.term.length,
);

const WORDS = new Map<string, Category>(
  ENTRIES.filter((e) => !e.term.includes(' ')).map((e) => [e.term, e.category]),
);

export function categorize(name: string): Category {
  const normalized = normalizeName(name);
  if (!normalized) return 'Other';
  const padded = ` ${normalized} `;

  const words = normalized.split(' ');
  if (words[0] === 'frozen' && words.length > 1) return 'Frozen';

  for (const { term, category } of PHRASES) {
    if (padded.includes(` ${term} `)) return category;
  }

  for (let i = words.length - 1; i >= 0; i -= 1) {
    const word = words[i]!;
    const hit = WORDS.get(word) ?? WORDS.get(word.replace(/-/g, ''));
    if (hit) return hit;
  }
  return 'Other';
}
