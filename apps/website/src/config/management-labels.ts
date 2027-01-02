/** Libellés français des valeurs enregistrées en base (partagés serveur et client). */
export const CATEGORY_LABELS = {
  DRUGS: 'Drogue',
  RAW_MATERIALS: 'Récolte',
  LAB: 'Labo',
  FOOD: 'Nourriture',
  CLOTHING: 'Vêtements',
  AMMO: 'Munitions',
  HEIST_GEAR: 'Utilitaire',
  MONEY: 'Argent',
  PISTOLS: 'Pistolets',
  RIFLES: 'Fusils automatiques',
  HEAVY_WEAPONS: 'Armes lourdes',
  MELEE_WEAPONS: 'Armes blanches',
  MISC: 'Divers',
} as const;

/** Prix d'un contrat drogue (ADR 0027). */
export const PRICE_KIND_LABELS = { WEEKLY: 'Par semaine', TOTAL: 'Au total' } as const;

export const CONTRACT_STATUS_LABELS = {
  ACTIVE: 'En cours',
  DONE: 'Terminé',
  CANCELLED: 'Annulé',
} as const;

/** Ce qu'est un autre groupe pour la famille, et réponses à un événement (ADR 0040). */
export const CREW_RELATION_LABELS = { ALLY: 'Allié', NEUTRAL: 'Neutre', ENEMY: 'Ennemi' } as const;
export const EVENT_ANSWER_LABELS = { YES: 'Présent', MAYBE: 'Peut-être', NO: 'Absent' } as const;

export type ItemCategoryKey = keyof typeof CATEGORY_LABELS;

/** Catégories proposées pour un coffre (ADR 0013), dans l'ordre d'affichage du stock. */
export const WAREHOUSE_CATEGORIES = [
  'DRUGS',
  'RAW_MATERIALS',
  'LAB',
  'FOOD',
  'CLOTHING',
  'HEIST_GEAR',
  'AMMO',
  'MONEY',
  'MISC',
] as const satisfies readonly ItemCategoryKey[];

/**
 * Catégories suivies arme par arme dans l'onglet Armes (ADR 0011), pas dans le stock. Les armes
 * blanches sont comptées dans le Stock, comme les autres objets.
 */
export const WEAPON_CATEGORIES: readonly ItemCategoryKey[] = ['PISTOLS', 'RIFLES', 'HEAVY_WEAPONS'];
export const isWeaponCategory = (category: string) =>
  (WEAPON_CATEGORIES as readonly string[]).includes(category);

export const ACTIVITY_LABELS = {
  NPC_SALE: 'Vente de drogue',
  TRANSACTION: 'Transac',
  LAB: 'Labo',
  HARVEST: 'Récolte',
  ACTION: 'Action',
  HEIST: 'Braquage',
} as const;

/** Les actions de la famille, dans l'ordre où elles sont proposées. */
export const ACTION_SUGGESTIONS = ['ATM', 'Go Fast', 'Cambu', 'Supérette'];
/** Les braquages, et le nombre de participants au plus (celui qui note compris). */
export const HEIST_SUGGESTIONS = ['Armurerie', 'Fleeca', 'Bijouterie'];
export const HEIST_MAX_PEOPLE = 4;

export const MOVEMENT_LABELS = {
  WITHDRAW: 'a retiré',
  DEPOSIT: 'a déposé',
  ADJUST: 'inventaire',
} as const;

export const LEDGER_LABELS = {
  INCOME: 'Entrée',
  EXPENSE: 'Sortie',
  LAUNDERING: 'Blanchiment',
} as const;

export const MONEY_LABELS = { CLEAN: 'Propre', DIRTY: 'Sale' } as const;

export const LEVEL_LABELS = { urgent: 'Urgent', ok: 'OK', high: 'Trop' } as const;

export const dollars = (value: number) => `${new Intl.NumberFormat('fr-FR').format(value)} $`;
export const count = (value: number) => new Intl.NumberFormat('fr-FR').format(value);
