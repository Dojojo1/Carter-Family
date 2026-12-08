/** Libellés français des valeurs enregistrées en base (partagés serveur et client). */
export const CATEGORY_LABELS = {
  DRUGS: 'Drogues',
  RAW_MATERIALS: 'Matières premières',
  MELEE_WEAPONS: 'Armes blanches',
  FIREARMS: 'Armes à feu',
  AMMO: 'Munitions',
  HEIST_GEAR: 'Matériel de braquage',
  MISC: 'Divers',
} as const;

export const RULE_LABELS = {
  JUSTIFY: 'À justifier',
  CONSUMABLE: 'Consommable',
  RETURN: 'À rendre',
} as const;

export const RULE_HELP = {
  JUSTIFY: 'Chaque sortie doit s’expliquer (vente, transac, utilisation).',
  CONSUMABLE: 'Pas suivi : on en prend sans avoir à justifier.',
  RETURN: 'Doit revenir à l’entrepôt (arme, matériel).',
} as const;

export const ACTIVITY_LABELS = {
  NPC_SALE: 'Vente PNJ',
  TRANSACTION: 'Transac',
  LAB: 'Labo',
  HARVEST: 'Récolte',
  ACTION: 'Action',
  HEIST: 'Braquage',
} as const;

export const ACTIVITY_HELP = {
  NPC_SALE: 'Drogue vendue aux PNJ : objets vendus et argent gagné.',
  TRANSACTION: 'Vente ou achat en gros : chacun indique ce qu’il a sorti.',
  LAB: 'Session de labo : matières utilisées et ce qui a été produit.',
  HARVEST: 'Récolte : quantités ramassées (comptent comme points de récolte).',
  ACTION: 'ATM, Go Fast, supérette, cambriolage…',
  HEIST: 'Braquage : participants, matériel utilisé, butin.',
} as const;

export const ACTION_SUGGESTIONS = ['ATM', 'Go Fast', 'Supérette', 'Cambriolage'];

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
