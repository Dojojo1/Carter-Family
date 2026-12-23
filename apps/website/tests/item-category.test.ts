import { describe, expect, it } from 'vitest';
import { guessItemCategory } from '../src/server/item-category';
import { matchesSearch } from '../src/utils/plain-text';

describe('guessItemCategory', () => {
  it('follows items already sorted with the same first word', () => {
    const known = [
      { name: 'Glock 17', category: 'PISTOLS' as const },
      { name: 'Champi Spore X ROUGE', category: 'RAW_MATERIALS' as const },
      { name: 'Truc Bleu', category: 'MISC' as const },
    ];
    expect(guessItemCategory('Glock 19', known)).toBe('PISTOLS');
    expect(guessItemCategory('Champi Mexicana V', known)).toBe('RAW_MATERIALS');
    expect(guessItemCategory('Truc Rouge', known)).toBeNull();
  });

  it('falls back to keywords, accents and case ignored', () => {
    expect(guessItemCategory('Cocaïne Pure À 95', [])).toBe('DRUGS');
    expect(guessItemCategory('Héroïne', [])).toBe('DRUGS');
    expect(guessItemCategory('Pochon De Mexicana', [])).toBe('DRUGS');
    expect(guessItemCategory('Champi Mexicana R', [])).toBe('RAW_MATERIALS');
    expect(guessItemCategory('Munition Pistolet', [])).toBe('AMMO');
    expect(guessItemCategory('Psilocybe Vert', [])).toBe('RAW_MATERIALS');
    expect(guessItemCategory('MAC-10', [])).toBe('RIFLES');
    expect(guessItemCategory('Machette', [])).toBe('MELEE_WEAPONS');
    expect(guessItemCategory("Cran d'arrêt violet", [])).toBe('MELEE_WEAPONS');
    expect(guessItemCategory('Marteau', [])).toBe('MELEE_WEAPONS');
    expect(guessItemCategory('Pistolet de combat', [])).toBe('PISTOLS');
    expect(guessItemCategory('AK-47', [])).toBe('HEAVY_WEAPONS');
    expect(guessItemCategory('Argent Sale', [])).toBe('MONEY');
    expect(guessItemCategory('Bouteille eau', [])).toBeNull();
  });
});

describe('matchesSearch', () => {
  it('finds the typed text anywhere in the name, accents and case ignored', () => {
    expect(matchesSearch('Héroïne', 'hero')).toBe(true);
    expect(matchesSearch('Pochon Sporyx', 'spo')).toBe(true);
    expect(matchesSearch('Pochon Sporyx', 'poc spo')).toBe(false);
    expect(matchesSearch('Pochon Sporyx', 'weed')).toBe(false);
    expect(matchesSearch('Cocaïne', '')).toBe(true);
  });
});
