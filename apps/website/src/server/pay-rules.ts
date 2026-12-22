/**
 * Rémunération des membres (ADR 0030). Chaque type d'activité a son pourcentage (Réglages) :
 * - vente de drogue et transac (vente) : sur le bénéfice, somme reçue moins le prix d'achat moyen
 *   des objets vendus ;
 * - braquage et action : sur le gain.
 * La part revient aux participants, à parts égales.
 */

export type PayRates = { drugSale: number; transaction: number; heist: number; action: number };

type Line = { itemId: string; quantity: number; produced: boolean; memberId: string | null };

export type PayActivity = {
  kind: 'NPC_SALE' | 'TRANSACTION' | 'LAB' | 'HARVEST' | 'ACTION' | 'HEIST';
  amount: number;
  /** Écriture de la transac : une sortie est un achat (pas de rémunération). */
  ledger: { kind: 'INCOME' | 'EXPENSE' | 'LAUNDERING' } | null;
  participants: { memberId: string }[];
  lines: Line[];
};

export type Purchase = { amount: number; lines: { itemId: string; quantity: number }[] };

/**
 * Prix d'achat moyen de chaque objet : total payé ÷ quantité, sur les achats d'un seul objet
 * (un achat de plusieurs objets ne dit pas le prix de chacun). Sans achat : le prix moyen saisi
 * dans Stock.
 */
export function averageCosts(purchases: Purchase[], manual: Map<string, number>) {
  const totals = new Map<string, { paid: number; quantity: number }>();
  for (const p of purchases) {
    const items = new Set(p.lines.map((l) => l.itemId));
    if (items.size !== 1 || p.amount <= 0) continue;
    const itemId = p.lines[0]!.itemId;
    const quantity = p.lines.reduce((sum, l) => sum + l.quantity, 0);
    const t = totals.get(itemId) ?? { paid: 0, quantity: 0 };
    t.paid += p.amount;
    t.quantity += quantity;
    totals.set(itemId, t);
  }
  const costs = new Map(manual);
  for (const [itemId, t] of totals) if (t.quantity > 0) costs.set(itemId, t.paid / t.quantity);
  return costs;
}

/** Rémunération totale d'une activité, avant partage entre les participants. */
export function activityPay(a: PayActivity, costs: Map<string, number>, rates: PayRates) {
  const sale = a.kind === 'NPC_SALE' || (a.kind === 'TRANSACTION' && a.ledger?.kind === 'INCOME');
  if (sale) {
    const cost = a.lines
      .filter((l) => !l.produced)
      .reduce((sum, l) => sum + l.quantity * (costs.get(l.itemId) ?? 0), 0);
    const profit = Math.max(0, a.amount - cost);
    return (profit * (a.kind === 'NPC_SALE' ? rates.drugSale : rates.transaction)) / 100;
  }
  if (a.kind === 'HEIST') return (a.amount * rates.heist) / 100;
  if (a.kind === 'ACTION') return (a.amount * rates.action) / 100;
  return 0;
}

/** Rémunération de chaque membre sur une liste d'activités, en dollars entiers. */
export function payByMember(
  activities: PayActivity[],
  costs: Map<string, number>,
  rates: PayRates,
) {
  const shares = new Map<string, number>();
  for (const a of activities) {
    const pay = activityPay(a, costs, rates);
    if (pay <= 0) continue;
    // Sans participant noté, la part va à ceux qui ont sorti les objets.
    const people = a.participants.length
      ? a.participants.map((p) => p.memberId)
      : [...new Set(a.lines.flatMap((l) => l.memberId ?? []))];
    for (const id of people) shares.set(id, (shares.get(id) ?? 0) + pay / people.length);
  }
  return new Map([...shares].map(([id, v]) => [id, Math.round(v)]));
}
