import type { RegistreMovement } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { isUniqueViolation } from './database-helpers';

type Prisma = DatabaseConnection['prisma'];

/** Effet d'un mouvement sur le stock de l'entrepôt. */
export function stockDelta(kind: 'WITHDRAW' | 'DEPOSIT' | 'ADJUST', quantity: number): number {
  if (kind === 'WITHDRAW') return -quantity;
  return quantity;
}

export type StockLevel = 'urgent' | 'ok' | 'high' | null;

/** Niveau du stock total d'un objet selon ses seuils (aucun seuil : pas de niveau). */
export function stockLevel(
  total: number,
  item: { urgentBelow: number | null; okUpTo: number | null },
): StockLevel {
  if (item.urgentBelow === null && item.okUpTo === null) return null;
  if (item.urgentBelow !== null && total < item.urgentBelow) return 'urgent';
  if (item.okUpTo !== null && total > item.okUpTo) return 'high';
  return 'ok';
}

/** Membre dont le nom RP correspond au nom écrit dans le registre (casse et espaces ignorés). */
export async function findMemberByName(prisma: Prisma, name: string) {
  const members = await prisma.member.findMany({
    where: { rpName: { equals: name.trim(), mode: 'insensitive' } },
    select: { id: true },
    take: 2,
  });
  // Deux membres du même nom : on ne devine pas.
  return members.length === 1 ? (members[0]?.id ?? null) : null;
}

/** Objet du registre retrouvé par son nom, ou créé dans « Divers » s'il est inconnu. */
async function findOrCreateItem(prisma: Prisma, name: string) {
  const existing = await prisma.item.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) return existing.id;
  try {
    return (await prisma.item.create({ data: { name }, select: { id: true } })).id;
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const again = await prisma.item.findUniqueOrThrow({ where: { name }, select: { id: true } });
    return again.id;
  }
}

/** Enregistre une ligne de registre envoyée par le bot ; une seule fois par message Discord. */
export async function recordRegistreMovement(
  prisma: Prisma,
  movement: RegistreMovement,
): Promise<'recorded' | 'duplicate' | 'ignored'> {
  const warehouse = await prisma.warehouse.findUnique({
    where: { discordChannelId: movement.channelId },
    select: { id: true },
  });
  if (!warehouse) return 'ignored';
  const known = await prisma.movement.findUnique({
    where: { discordMessageId: movement.messageId },
    select: { id: true },
  });
  if (known) return 'duplicate';
  const [itemId, memberId] = await Promise.all([
    findOrCreateItem(prisma, movement.itemName),
    findMemberByName(prisma, movement.actorName),
  ]);
  try {
    await prisma.movement.create({
      data: {
        warehouseId: warehouse.id,
        itemId,
        memberId,
        actorName: movement.actorName,
        kind: movement.kind,
        quantity: movement.quantity,
        at: new Date(movement.at),
        source: 'DISCORD',
        discordMessageId: movement.messageId,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return 'duplicate';
    throw error;
  }
  return 'recorded';
}

/** Stock par entrepôt et par objet (somme des mouvements). */
export async function stockByWarehouse(prisma: Prisma) {
  const groups = await prisma.movement.groupBy({
    by: ['warehouseId', 'itemId', 'kind'],
    _sum: { quantity: true },
  });
  const stock = new Map<string, Map<string, number>>();
  for (const g of groups) {
    const byItem = stock.get(g.warehouseId) ?? new Map<string, number>();
    byItem.set(g.itemId, (byItem.get(g.itemId) ?? 0) + stockDelta(g.kind, g._sum.quantity ?? 0));
    stock.set(g.warehouseId, byItem);
  }
  return stock;
}

export type BalanceRow = {
  memberId: string;
  itemId: string;
  withdrawn: number;
  /** Produit ou récolté par le membre (déclaré dans une activité). */
  produced: number;
  deposited: number;
  /** Sorti de ses mains d'après les déclarations (vendu, utilisé, donné). */
  declared: number;
  /** Retiré + produit − reposé − sorti déclaré : ce qu'il devrait avoir en main. */
  unexplained: number;
};

/** Combine retraits, productions, dépôts et sorties déclarées en un solde par membre et objet. */
export function computeBalances(
  movements: { memberId: string | null; itemId: string; kind: string; quantity: number }[],
  lines: { memberId: string | null; itemId: string; quantity: number; produced: boolean }[],
): BalanceRow[] {
  const rows = new Map<string, BalanceRow>();
  const row = (memberId: string, itemId: string) => {
    const key = `${memberId}:${itemId}`;
    let r = rows.get(key);
    if (!r) {
      r = {
        memberId,
        itemId,
        withdrawn: 0,
        produced: 0,
        deposited: 0,
        declared: 0,
        unexplained: 0,
      };
      rows.set(key, r);
    }
    return r;
  };
  for (const m of movements) {
    if (!m.memberId) continue;
    if (m.kind === 'WITHDRAW') row(m.memberId, m.itemId).withdrawn += m.quantity;
    if (m.kind === 'DEPOSIT') row(m.memberId, m.itemId).deposited += m.quantity;
  }
  for (const l of lines) {
    if (!l.memberId) continue;
    if (l.produced) row(l.memberId, l.itemId).produced += l.quantity;
    else row(l.memberId, l.itemId).declared += l.quantity;
  }
  for (const r of rows.values())
    r.unexplained = r.withdrawn + r.produced - r.deposited - r.declared;
  return [...rows.values()];
}

/** Soldes sur une période (ou depuis toujours), objets consommables exclus. */
export async function balances(
  prisma: Prisma,
  { from, to, memberId }: { from?: Date; to?: Date; memberId?: string } = {},
) {
  const at = from || to ? { ...(from && { gte: from }), ...(to && { lt: to }) } : undefined;
  const tracked = { rule: { not: 'CONSUMABLE' as const } };
  const [movements, lines] = await Promise.all([
    prisma.movement.findMany({
      where: {
        kind: { in: ['WITHDRAW', 'DEPOSIT'] },
        memberId: memberId ?? { not: null },
        item: tracked,
        ...(at && { at }),
      },
      select: { memberId: true, itemId: true, kind: true, quantity: true },
    }),
    prisma.activityLine.findMany({
      where: {
        memberId: memberId ?? { not: null },
        item: tracked,
        ...(at && { activity: { at } }),
      },
      select: { memberId: true, itemId: true, quantity: true, produced: true },
    }),
  ]);
  return computeBalances(movements, lines);
}

/**
 * Écarts ouverts : solde depuis toujours moins ce qu'un chef a déjà validé.
 * Au-delà de la tolérance, l'écart est à traiter.
 */
export async function openGaps(prisma: Prisma, { memberId }: { memberId?: string } = {}) {
  const [rows, reviews] = await Promise.all([
    balances(prisma, memberId ? { memberId } : {}),
    prisma.justificationReview.findMany({
      where: memberId ? { memberId } : {},
      orderBy: { createdAt: 'asc' },
      select: { memberId: true, itemId: true, status: true, quantity: true, createdAt: true },
    }),
  ]);
  const settled = new Map<string, number>();
  const asked = new Map<string, Date>();
  for (const r of reviews) {
    const key = `${r.memberId}:${r.itemId}`;
    if (r.status === 'VALIDATED') {
      settled.set(key, (settled.get(key) ?? 0) + r.quantity);
      asked.delete(key);
    } else asked.set(key, r.createdAt);
  }
  return rows.map((r) => {
    const key = `${r.memberId}:${r.itemId}`;
    return { ...r, open: r.unexplained - (settled.get(key) ?? 0), askedAt: asked.get(key) ?? null };
  });
}
