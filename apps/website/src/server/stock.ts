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

/**
 * Sépare le numéro de série d'un nom lu dans un registre :
 * « Poing américain (HRR9HSYBTY) » → nom « Poing américain », série « HRR9HSYBTY ».
 */
export function splitSerial(itemName: string): { name: string; serial: string | null } {
  const match = /^(.*\S)\s*\(([A-Za-z0-9-]{4,24})\)$/.exec(itemName.trim());
  return match?.[1] && match[2]
    ? { name: match[1], serial: match[2].toUpperCase() }
    : { name: itemName.trim(), serial: null };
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
  const { name, serial } = splitSerial(movement.itemName);
  const [itemId, memberId] = await Promise.all([
    findOrCreateItem(prisma, name),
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
  // Arme avec numéro de série : sortie au nom du membre, ou rangée dans ce coffre (ADR 0011).
  if (serial) {
    const place =
      movement.kind === 'WITHDRAW'
        ? { warehouseId: null, holderId: memberId }
        : { warehouseId: warehouse.id, holderId: null };
    await prisma.weapon.upsert({
      where: { serial },
      create: { itemId, serial, ...place },
      update: place,
    });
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
