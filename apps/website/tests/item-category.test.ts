import { describe, expect, it } from 'vitest';
import {
  duplicateItemGroups,
  guessItemCategory,
  isGenericWeaponName,
  itemsToCheck,
  sameItemName,
} from '../src/server/item-category';
import type { ItemCategory } from '../src/server/database-helpers';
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
    expect(guessItemCategory('Ticket à gratter', [])).toBeNull();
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

describe('weapon models', () => {
  it('ties each name of a model to it, and only those', () => {
    expect(sameItemName('Glock / Pistolet de combats', 'Pistolet de combat')).toBe(true);
    expect(sameItemName('Glock / Pistolet de combats', 'glock')).toBe(true);
    expect(sameItemName('Glock / Pistolet de combats', 'Pistolet')).toBe(false);
    expect(sameItemName('Glock / Pistolet de combats', 'Glock 17')).toBe(false);
    expect(sameItemName('Pistolet 17 / Glock 17', 'Pistolet 17')).toBe(true);
    expect(sameItemName('Pistolet 17 / Glock 17', 'Pistolet')).toBe(false);
    expect(sameItemName('AK47', 'AK-47')).toBe(true);
    expect(sameItemName('Spas 12', 'Spas 12 Scié')).toBe(false);
  });

  it('flags the names the game gives to several models', () => {
    expect(isGenericWeaponName('Pistolet')).toBe(true);
    expect(isGenericWeaponName('pistolets')).toBe(true);
    expect(isGenericWeaponName('Pistolet de combat')).toBe(false);
    expect(isGenericWeaponName('Colt')).toBe(false);
  });

  it('files each model of the family list in its category', () => {
    expect(guessItemCategory('Pistolet de combat', [])).toBe('PISTOLS');
    expect(guessItemCategory('SNS PICO', [])).toBe('PISTOLS');
    expect(guessItemCategory('Canon scié', [])).toBe('HEAVY_WEAPONS');
    expect(guessItemCategory('UMP 45', [])).toBe('HEAVY_WEAPONS');
    expect(guessItemCategory('Mini Uzi Tactif', [])).toBe('RIFLES');
  });
});

describe('duplicateItemGroups', () => {
  it('groups the same item written two ways and leaves the others out', () => {
    const groups = duplicateItemGroups([
      { name: 'H-47' },
      { name: 'Cocaïne' },
      { name: 'H 47' },
      { name: 'Cocaine' },
      { name: 'Héroïne' },
    ]);
    expect(groups.map((g) => g.map((i) => i.name))).toEqual([
      ['H-47', 'H 47'],
      ['Cocaïne', 'Cocaine'],
    ]);
  });
});

describe('itemsToCheck', () => {
  const bot = (name: string, category: ItemCategory) => ({
    name,
    category,
    categoryCheckedAt: null,
  });
  it('flags items the bot filed where their name does not belong, with a suggestion', () => {
    const checks = itemsToCheck([
      bot('Extincteur', 'DRUGS'),
      bot("Feu d'artifice fusée", 'DRUGS'),
      bot("Feu d'artifice fontaine", 'DRUGS'),
      bot('Munition de pistolet', 'DRUGS'),
      bot('Cocaïne', 'DRUGS'),
      bot('Tenue', 'MISC'),
    ]);
    expect(checks.map((c) => [c.item.name, c.suggestion])).toEqual([
      ['Extincteur', 'HEIST_GEAR'],
      ["Feu d'artifice fusée", 'MISC'],
      ["Feu d'artifice fontaine", 'MISC'],
      ['Munition de pistolet', 'AMMO'],
    ]);
  });

  it('leaves alone what someone validated and what a validated item vouches for', () => {
    const checks = itemsToCheck([
      { name: 'Cristal bleu', category: 'DRUGS', categoryCheckedAt: new Date() },
      bot('Cristal rose', 'DRUGS'),
    ]);
    expect(checks).toEqual([]);
  });
});

describe('guessItemCategory: everyday items', () => {
  it.each([
    ['Menu boeuf', 'FOOD'],
    ['Bouteille eau', 'FOOD'],
    ['Coca-Cola', 'FOOD'],
    ['Epée de glace', 'MELEE_WEAPONS'],
    ['Club de golf', 'MELEE_WEAPONS'],
    ['Lampe Torche', 'MELEE_WEAPONS'],
    ['Tenue', 'CLOTHING'],
    ['Haut', 'CLOTHING'],
    ['Chaussures', 'CLOTHING'],
    ["Boucles d'oreilles", 'CLOTHING'],
    ['Kit de réparation', 'HEIST_GEAR'],
    ["Bidon d'essence", 'HEIST_GEAR'],
    ['Extincteur', 'HEIST_GEAR'],
    ['Cocaïne', 'DRUGS'],
  ])('%s → %s', (name, category) => {
    expect(guessItemCategory(name, [])).toBe(category);
  });

  it('leaves unknown names in Misc', () => {
    expect(guessItemCategory('Ticket à gratter', [])).toBeNull();
    expect(guessItemCategory("Feu d'artifice fusée", [])).toBeNull();
  });
});
