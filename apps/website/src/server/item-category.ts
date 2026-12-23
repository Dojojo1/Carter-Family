import type { ItemCategory } from './database-helpers';
import { GENERIC_WEAPON_NAMES, WEAPON_MODELS } from '../config/weapon-models';
import { plainText } from '../utils/plain-text';

// Catégorie d'un objet devinée d'après son nom (ADR 0014) : du texte seulement, sans base.

/**
 * Débuts de mots typiques de chaque catégorie, du plus précis au plus large : « Munition Pistolet »
 * est une munition et « Champi Mexicana » une récolte, d'où l'ordre. Trois lettres ou moins : mot
 * entier seulement (« mac » ne doit pas prendre « machette »).
 */
const KEYWORDS: [ItemCategory, string[]][] = [
  ['AMMO', ['munition', 'balle', 'chargeur', 'cartouche']],
  ['MONEY', ['argent', 'billet', 'cash']],
  [
    'RAW_MATERIALS',
    ['champi', 'psilocybe', 'amanita', 'graine', 'fertilisant', 'feuille', 'bouture', 'plant'],
  ],
  [
    'DRUGS',
    [
      'cocaine',
      'coke',
      'crack',
      'heroine',
      'meth',
      'ecstasy',
      'mdma',
      'salvia',
      'lean',
      'weed',
      'cannabis',
      'opium',
      'pochon',
      'joint',
      'lsd',
      'ketamine',
      'tranq',
      'mexicana',
      'sporex',
      'morphine',
      'fentanyl',
    ],
  ],
  ['PISTOLS', ['pistolet', 'glock', 'beretta', 'berreta', 'colt', 'revolver', 'calibre', 'deagle']],
  ['RIFLES', ['smg', 'uzi', 'mac', 'tec9', 'mp5', 'mp5k', 'carabine']],
  ['HEAVY_WEAPONS', ['ak', 'fusil', 'pompe', 'spas', 'sniper', 'rpg']],
  [
    'MELEE_WEAPONS',
    [
      'couteau',
      'batte',
      'machette',
      'hache',
      'poing',
      'crant',
      'cran',
      'matraque',
      'katana',
      'pied',
      'marteau',
      'epee',
      'sabre',
      'poignard',
      'dague',
      'lame',
      'club',
      'golf',
      'lampe',
      'torche',
      'cle',
      'pelle',
      'tesson',
    ],
  ],
  [
    'HEIST_GEAR',
    [
      'perceuse',
      'carte',
      'plaque',
      'serflex',
      'crochet',
      'thermite',
      'kit',
      'reparation',
      'bidon',
      'essence',
      'outil',
      'telephone',
      'ordinateur',
      'radio',
      'gps',
      'jumelle',
      'corde',
      'menotte',
      'extincteur',
      'kevlar',
      'pare',
    ],
  ],
  [
    'CLOTHING',
    [
      'tenue',
      'haut',
      'pantalon',
      'jean',
      'chaussure',
      'basket',
      'botte',
      'masque',
      'chapeau',
      'casquette',
      'bonnet',
      'veste',
      'manteau',
      'pull',
      'sweat',
      'shirt',
      'chemise',
      'gant',
      'montre',
      'lunette',
      'bracelet',
      'collier',
      'bague',
      'boucle',
      'chaine',
      'cravate',
      'ceinture',
      'vetement',
    ],
  ],
  [
    'FOOD',
    [
      'menu',
      'burger',
      'sandwich',
      'pizza',
      'frite',
      'taco',
      'donut',
      'beignet',
      'eau',
      'soda',
      'cola',
      'sprite',
      'jus',
      'boisson',
      'cafe',
      'biere',
      'vin',
      'whisky',
      'vodka',
      'chips',
      'bonbon',
      'chocolat',
      'gateau',
      'pain',
      'viande',
      'poulet',
      'boeuf',
      'salade',
      'pomme',
      'banane',
      'nourriture',
      'repas',
      'bouteille',
      'canette',
    ],
  ],
];

const words = (name: string) =>
  plainText(name)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Catégorie la plus fréquente, si une seule l'emporte. */
function majority(categories: ItemCategory[]): ItemCategory | null {
  const counts = new Map<ItemCategory, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  if (!ranked[0] || ranked[0][1] === ranked[1]?.[1]) return null;
  return ranked[0][0];
}

/**
 * Formes comparables d'un nom : un par morceau séparé par « / », sans accents, majuscules, espaces
 * ni tirets, et sans le « s » du pluriel (« Pistolet de combats » = « pistolet de combat »,
 * « AK-47 » = « AK47 »).
 */
export function nameForms(name: string) {
  return name
    .split('/')
    .map((part) =>
      words(part)
        .map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
        .join(''),
    )
    .filter(Boolean);
}

/** Deux noms du même objet : un de leurs noms est le même (« Glock / Pistolet de combats »). */
export function sameItemName(a: string, b: string) {
  const forms = nameForms(a);
  return nameForms(b).some((f) => forms.includes(f));
}

/**
 * Objets du catalogue qui sont le même objet sous deux noms (« H-47 » et « H 47 », « Cocaine » et
 * « Cocaïne ») : un groupe par objet, seulement ceux qui ont au moins un doublon.
 */
export function duplicateItemGroups<T extends { name: string }>(items: readonly T[]): T[][] {
  const groups: T[][] = [];
  for (const item of items) {
    const group = groups.find((g) => g.some((other) => sameItemName(other.name, item.name)));
    if (group) group.push(item);
    else groups.push([item]);
  }
  return groups.filter((g) => g.length > 1);
}

/** Nom donné par le jeu à plusieurs modèles d'armes : le modèle reste à préciser. */
export const isGenericWeaponName = (name: string) =>
  GENERIC_WEAPON_NAMES.some((generic) => sameItemName(generic, name));

/**
 * Catégorie probable d'un objet inconnu. D'abord celle d'un modèle d'arme de la famille
 * (`WEAPON_MODELS`), puis celle des objets déjà rangés qui commencent par le même mot (« Glock 19 »
 * rejoint « Glock 17 ») : le Catalogue fait loi. Sinon un mot-clé connu. Rien de sûr : null.
 */
export function guessItemCategory(
  name: string,
  known: { name: string; category: ItemCategory }[],
): ItemCategory | null {
  // un modèle d'arme de la famille : sa catégorie fait loi
  const model = WEAPON_MODELS.find((m) => sameItemName(m.name, name));
  if (model) return model.category;
  const nameWords = words(name);
  const first = nameWords[0];
  if (!first) return null;
  if (first.length >= 3) {
    const learned = majority(
      known
        .filter((k) => k.category !== 'MISC' && words(k.name)[0] === first)
        .map((k) => k.category),
    );
    if (learned) return learned;
  }
  for (const [category, starts] of KEYWORDS)
    if (nameWords.some((w) => starts.some((s) => (s.length <= 3 ? w === s : w.startsWith(s)))))
      return category;
  return null;
}

type CheckedItem = { name: string; category: ItemCategory; categoryCheckedAt: Date | null };

/**
 * Objets dont la catégorie est sûre : choisie ou validée par quelqu'un, ou confirmée par le nom
 * seul (modèle d'arme, mot-clé). Eux seuls servent d'exemples pour deviner les autres : un objet mal
 * rangé ne doit pas en entraîner un autre (ADR 0034).
 */
export function trustedItems<T extends CheckedItem>(items: readonly T[]): T[] {
  return items.filter(
    (i) => i.categoryCheckedAt !== null || guessItemCategory(i.name, []) === i.category,
  );
}

/**
 * Vérification automatique du Catalogue : objets posés par le bot (pas encore validés) dont le nom
 * ne colle pas à la catégorie, avec la catégorie proposée (« Divers » si le nom ne dit rien).
 */
export function itemsToCheck<T extends CheckedItem>(
  items: readonly T[],
): { item: T; suggestion: ItemCategory }[] {
  const trusted = trustedItems(items);
  return items.flatMap((item) => {
    if (item.category === 'MISC' || trusted.includes(item)) return [];
    const suggestion = guessItemCategory(item.name, trusted) ?? 'MISC';
    return suggestion === item.category ? [] : [{ item, suggestion }];
  });
}
