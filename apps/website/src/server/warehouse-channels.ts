import type { ItemCategory } from './database-helpers';
import { plainText } from '../utils/plain-text';

// Règles de nommage des salons de coffres Discord (ADR 0013, 0014) : du texte seulement, sans base.

/** Mot du salon Discord (« entrepot-drogue-01 ») vers la catégorie du coffre (ADR 0013). */
const CHANNEL_CATEGORIES: Record<string, ItemCategory> = {
  drogue: 'DRUGS',
  drogues: 'DRUGS',
  recolte: 'RAW_MATERIALS',
  recoltes: 'RAW_MATERIALS',
  labo: 'LAB',
  labos: 'LAB',
  nourriture: 'FOOD',
  utilitaire: 'HEIST_GEAR',
  utilitaires: 'HEIST_GEAR',
  munition: 'AMMO',
  munitions: 'AMMO',
  argent: 'MONEY',
};

/** Devine la catégorie d'un coffre d'après le nom de son salon ; émojis et accents ignorés. */
export function categoryFromChannel(channelName: string | undefined): ItemCategory | null {
  if (!channelName) return null;
  const word = /entrepots?[-_ ]([a-z]+)/.exec(plainText(channelName))?.[1];
  return (word && CHANNEL_CATEGORIES[word]) || null;
}

/** Un salon est un coffre quand son nom contient « entrepot » (émojis et accents ignorés). */
export function isWarehouseChannel(channelName: string): boolean {
  return plainText(channelName).includes('entrepot');
}

/**
 * Nom lisible d'un coffre tiré de son salon : « 📦・entrepot-drogue-01 » → « Entrepôt drogue 01 »,
 * « logs-entrepot-labo » → « Entrepôt labo ».
 */
export function warehouseNameFromChannel(channelName: string): string {
  const name = channelName
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // « logs entrepot labo » : le lieu seulement, pas le mot du salon de registre
    .replace(/^(logs?|registres?)\s+/i, '')
    .replace(/^entrep[oô]ts?\b/i, 'Entrepôt');
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 60) || 'Entrepôt';
}
