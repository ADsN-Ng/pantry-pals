import { describe, expect, it } from 'vitest';
import { categorize, normalizeName, singular } from '../lib/categorize';

describe('categorize', () => {
  it.each([
    ['Bananas', 'Produce'],
    ['avocados', 'Produce'],
    ['Red capsicum', 'Produce'],
    ['2kg potatoes', 'Produce'],
    ['Baby spinach', 'Produce'],
    ['Oat milk', 'Dairy'],
    ['MILK', 'Dairy'],
    ['Free range eggs', 'Dairy'],
    ['Greek yoghurt', 'Dairy'],
    ['Sourdough loaf', 'Bakery'],
    ['Crumpets', 'Bakery'],
    ['Beef mince', 'Meat'],
    ['Snags', 'Meat'],
    ['Prawns', 'Meat'],
    ['Peanut butter', 'Pantry'],
    ['Vegemite', 'Pantry'],
    ['Weet-Bix', 'Pantry'],
    ['Tim Tams', 'Pantry'],
    ['Chicken stock', 'Pantry'],
    ['Tomato sauce', 'Pantry'],
    ['Frozen peas', 'Frozen'],
    ['Ice cream', 'Frozen'],
    ['Sparkling water', 'Drinks'],
    ['Ginger beer', 'Drinks'],
    ['Coffee beans', 'Drinks'],
    ['Toilet paper', 'Household'],
    ['Dishwashing liquid', 'Household'],
    ['Nappies', 'Household'],
    ['Something unusual', 'Other'],
    ['', 'Other'],
  ])('%s -> %s', (name, expected) => {
    expect(categorize(name)).toBe(expected);
  });

  it('prefers the head noun at the end of the name', () => {
    expect(categorize('Chocolate milk')).toBe('Dairy');
    expect(categorize('Apple juice')).toBe('Drinks');
  });
});

describe('normalizeName', () => {
  it('drops quantities and punctuation and singularises', () => {
    expect(normalizeName('6x Free-Range EGGS!')).toBe('free-range egg');
    expect(normalizeName("Arnott's Tim Tams 200g")).toBe('arnott tim tam');
  });

  it('handles common plural forms', () => {
    expect(singular('berries')).toBe('berry');
    expect(singular('tomatoes')).toBe('tomato');
    expect(singular('peaches')).toBe('peach');
    expect(singular('glass')).toBe('glass');
  });
});
