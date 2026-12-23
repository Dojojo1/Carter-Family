import type { ItemCategoryKey } from './management-labels';

/**
 * Modèles d'armes de la famille, avec leur catégorie. Un « / » sépare les noms d'un même modèle
 * (« Glock / Pistolet de combats ») : un registre qui écrit l'un ou l'autre parle du même objet.
 * Pistolets ; fusils à pompe et fusils : armes lourdes ; mitraillettes : fusils automatiques.
 */
export const WEAPON_MODELS: readonly { name: string; category: ItemCategoryKey }[] = [
  ...[
    'Pistolet Artisanal',
    'SNS PICO',
    'Colt',
    'P88',
    'M9A3 / Berreta',
    'Glock / Pistolet de combats',
    'Pistolet 17 / Glock 17',
    'Pistolet en céramique',
    'Calibre 50',
    'Berreta (Pistolet MK2)',
    'Pistolet Lourd',
    'Revolver',
  ].map((name) => ({ name, category: 'PISTOLS' as const })),
  ...[
    'Canon Scié',
    'Spas 12',
    'Spas 12 Scié',
    'Fusil à pompe tactique',
    'Fusil compact',
    'UMP 45',
    'SG552',
    'Fusil Lourd',
    'Thompson',
    'AK47',
  ].map((name) => ({ name, category: 'HEAVY_WEAPONS' as const })),
  ...['Micro SMG', 'Mini SMG', 'Tactical SMG', 'TEC9', 'Mini Uzi Tactif', 'MAC-10', 'MP5K'].map(
    (name) => ({ name, category: 'RIFLES' as const }),
  ),
];

/**
 * Noms que le jeu donne à plusieurs modèles dans les registres (« Pistolet » pour un Colt comme
 * pour un Berreta) : seul le numéro de série dit lequel. Une arme arrivée sous un de ces noms est
 * « à préciser » dans Armes.
 */
export const GENERIC_WEAPON_NAMES: readonly string[] = ['Pistolet'];
