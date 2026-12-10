import type { DiscordChannel, RegistreMovement } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { isUniqueViolation, type ItemCategory } from './database-helpers';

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

/**
 * Objet du registre retrouvé par son nom ; s'il est inconnu, il est créé dans la catégorie du coffre
 * où il apparaît pour la première fois, sinon dans « Divers » (ADR 0014).
 */
async function findOrCreateItem(prisma: Prisma, name: string, category: ItemCategory | null) {
  const existing = await prisma.item.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) return existing.id;
  try {
    return (
      await prisma.item.create({
        data: { name, category: category ?? 'MISC' },
        select: { id: true },
      })
    ).id;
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

const plainName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Devine la catégorie d'un coffre d'après le nom de son salon ; émojis et accents ignorés. */
export function categoryFromChannel(channelName: string | undefined): ItemCategory | null {
  if (!channelName) return null;
  const word = /entrepots?[-_ ]([a-z]+)/.exec(plainName(channelName))?.[1];
  return (word && CHANNEL_CATEGORIES[word]) || null;
}

/** Un salon est un coffre quand son nom contient « entrepot » (émojis et accents ignorés). */
export function isWarehouseChannel(channelName: string): boolean {
  return plainName(channelName).includes('entrepot');
}

/** Nom lisible d'un coffre tiré de son salon : « 📦・entrepot-drogue-01 » → « Entrepôt drogue 01 ». */
export function warehouseNameFromChannel(channelName: string): string {
  const name = channelName
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^entrep[oô]ts?\b/i, 'Entrepôt');
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 60) || 'Entrepôt';
}

/**
 * Coffre du salon : créé s'il n'existe pas, renommé comme le salon tant que son nom n'a pas été
 * changé sur le site, catégorie devinée tant que personne ne l'a choisie (ADR 0013, 0014).
 */
export async function ensureWarehouse(prisma: Prisma, channel: DiscordChannel) {
  const name = warehouseNameFromChannel(channel.name);
  const guessed = categoryFromChannel(channel.name);
  const existing = await prisma.warehouse.findUnique({
    where: { discordChannelId: channel.id },
    select: { id: true, name: true, category: true, nameFromDiscord: true },
  });
  // Deux salons au même nom : le second garde la fin de son identifiant pour rester unique.
  const withSuffix = `${name.slice(0, 52)} · ${channel.id.slice(-4)}`;
  if (!existing) {
    const data = { discordChannelId: channel.id, nameFromDiscord: true, category: guessed };
    for (const candidate of [name, withSuffix]) {
      try {
        return await prisma.warehouse.create({
          data: { ...data, name: candidate },
          select: { id: true, category: true },
        });
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        // Créé entre-temps par un autre appel : on le reprend.
        const again = await prisma.warehouse.findUnique({
          where: { discordChannelId: channel.id },
          select: { id: true, category: true },
        });
        if (again) return again;
      }
    }
    throw new Error('Warehouse name unavailable.');
  }
  const category = existing.category ?? guessed;
  const rename = existing.nameFromDiscord && existing.name !== name && existing.name !== withSuffix;
  if (category !== existing.category || rename) {
    for (const candidate of rename ? [name, withSuffix] : [existing.name]) {
      try {
        await prisma.warehouse.update({
          where: { id: existing.id },
          data: { category, name: candidate },
        });
        break;
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }
    }
  }
  return { id: existing.id, category };
}

/**
 * Liste des salons envoyée par le bot : chaque salon « entrepot » a son coffre, à jour.
 * Renvoie aussi les salons reliés à un coffre (y compris à la main) avec leur dernier message
 * enregistré : le bot rattrape ce qui a été posté depuis.
 */
export async function syncWarehouseChannels(prisma: Prisma, channels: DiscordChannel[]) {
  const warehouses = channels.filter((channel) => isWarehouseChannel(channel.name));
  for (const channel of warehouses) await ensureWarehouse(prisma, channel);
  const linked = await prisma.warehouse.findMany({
    where: { discordChannelId: { in: channels.map((channel) => channel.id) } },
    select: { id: true, discordChannelId: true },
  });
  const warehouseChannels = [];
  for (const { id, discordChannelId } of linked) {
    if (!discordChannelId) continue;
    const last = await prisma.movement.findFirst({
      where: { warehouseId: id, discordMessageId: { not: null } },
      orderBy: { at: 'desc' },
      select: { discordMessageId: true },
    });
    warehouseChannels.push({
      id: discordChannelId,
      ...(last?.discordMessageId ? { lastMessageId: last.discordMessageId } : {}),
    });
  }
  return { warehouses: warehouses.length, warehouseChannels };
}

/** Enregistre une ligne de registre envoyée par le bot ; une seule fois par message Discord. */
export async function recordRegistreMovement(
  prisma: Prisma,
  movement: RegistreMovement,
): Promise<'recorded' | 'duplicate' | 'ignored'> {
  // Un salon « entrepot » inconnu devient un coffre ; les autres salons doivent être reliés à la main.
  const { channelId, channelName } = movement;
  const warehouse =
    channelName && isWarehouseChannel(channelName)
      ? await ensureWarehouse(prisma, { id: channelId, name: channelName })
      : await prisma.warehouse.findUnique({
          where: { discordChannelId: channelId },
          select: { id: true, category: true },
        });
  if (!warehouse) return 'ignored';
  const known = await prisma.movement.findUnique({
    where: { discordMessageId: movement.messageId },
    select: { id: true },
  });
  if (known) return 'duplicate';
  const { name, serial } = splitSerial(movement.itemName);
  const [itemId, memberId] = await Promise.all([
    findOrCreateItem(prisma, name, warehouse.category),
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
