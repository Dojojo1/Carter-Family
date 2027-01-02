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

/** « logs_cave1 », « 📋・logs_patate » : registre d'un lieu, quel que soit son nom. */
const LOGS_CHANNEL = /^[^a-z0-9]*logs_+(?=[a-z0-9])/;

/** Devine la catégorie d'un coffre d'après le nom de son salon ; émojis et accents ignorés. */
export function categoryFromChannel(channelName: string | undefined): ItemCategory | null {
  if (!channelName) return null;
  const name = plainText(channelName);
  const place = LOGS_CHANNEL.test(name) ? name.replace(LOGS_CHANNEL, '') : '';
  const word = (/entrepots?[-_ ]([a-z]+)/.exec(name) ?? /^([a-z]+)/.exec(place))?.[1];
  return (word && CHANNEL_CATEGORIES[word]) || null;
}

/** Un salon est un coffre quand son nom contient « entrepot » ou commence par « logs_ » (émojis et accents ignorés). */
export function isWarehouseChannel(channelName: string): boolean {
  const name = plainText(channelName);
  return name.includes('entrepot') || LOGS_CHANNEL.test(name);
}

/**
 * Nom lisible d'un coffre tiré de son salon : « 📦・entrepot-drogue-01 » → « Entrepôt drogue 01 »,
 * « logs-entrepot-labo » → « Entrepôt labo », « logs_cave1 » → « Cave 1 ».
 */
export function warehouseNameFromChannel(channelName: string): string {
  // « logs_cave1 » : le numéro est détaché du lieu
  const spaced = LOGS_CHANNEL.test(plainText(channelName))
    ? channelName.replace(/(\p{L})(\d+)$/u, '$1 $2')
    : channelName;
  const name = spaced
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // « logs entrepot labo » : le lieu seulement, pas le mot du salon de registre
    .replace(/^(logs?|registres?)\s+/i, '')
    .replace(/^entrep[oô]ts?\b/i, 'Entrepôt');
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 60) || 'Entrepôt';
}
