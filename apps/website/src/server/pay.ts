import type { Database } from '@carter-family/database';
import { averageCosts, payByMember, type PayRates } from './pay-rules';
import { readSettings } from './settings';

export async function readPayRates(prisma: Database): Promise<PayRates> {
  const s = await readSettings(prisma);
  return {
    drugSale: Number(s.payDrugSale) || 0,
    transaction: Number(s.payTransaction) || 0,
    heist: Number(s.payHeist) || 0,
    action: Number(s.payAction) || 0,
  };
}

/** Prix d'achat moyen de chaque objet, d'après les transacs « On récupère ». */
export async function loadCosts(prisma: Database) {
  const [purchases, items] = await Promise.all([
    prisma.activity.findMany({
      where: { kind: 'TRANSACTION', ledger: { kind: 'EXPENSE' } },
      select: { amount: true, lines: { select: { itemId: true, quantity: true } } },
    }),
    prisma.item.findMany({
      where: { unitPrice: { gt: 0 } },
      select: { id: true, unitPrice: true },
    }),
  ]);
  return averageCosts(purchases, new Map(items.map((i) => [i.id, i.unitPrice])));
}

/** Prix d'achat connus, par nom d'objet (Réglages, Rémunération). */
export async function loadCostTable(prisma: Database) {
  const [costs, items] = await Promise.all([
    loadCosts(prisma),
    prisma.item.findMany({ select: { id: true, name: true } }),
  ]);
  return items
    .filter((i) => (costs.get(i.id) ?? 0) > 0)
    .map((i) => ({ name: i.name, cost: costs.get(i.id) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

/** Rémunération de chaque membre pour une semaine. */
export async function weekPay(prisma: Database, week: { start: Date; end: Date }) {
  const [activities, costs, rates] = await Promise.all([
    prisma.activity.findMany({
      where: { at: { gte: week.start, lt: week.end }, kind: { notIn: ['LAB', 'HARVEST'] } },
      select: {
        kind: true,
        amount: true,
        ledger: { select: { kind: true } },
        participants: { select: { memberId: true } },
        lines: { select: { itemId: true, quantity: true, produced: true, memberId: true } },
      },
    }),
    loadCosts(prisma),
    readPayRates(prisma),
  ]);
  return payByMember(activities, costs, rates);
}
