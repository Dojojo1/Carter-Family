import type { DiscordChannel, RegistreMovement } from '@carter-family/contracts';
import type { Database, Prisma, Transaction } from '@carter-family/database';

export type { Item, Warehouse } from '@carter-family/database';
import { isUniqueViolation } from './database-helpers';
import {
  duplicateItemGroups,
  guessItemCategory,
  sameItemName,
  trustedItems,
} from './item-category';
import { plainName } from '../utils/plain-text';
import {
  categoryFromChannel,
  isWarehouseChannel,
  warehouseNameFromChannel,
} from './warehouse-channels';

/** Effet d'un mouvement sur le stock de l'entrepôt. */
function stockDelta(kind: 'WITHDRAW' | 'DEPOSIT' | 'ADJUST', quantity: number): number {
  if (kind === 'WITHDRAW') return -quantity;
  return quantity;
}

type StockLevel = 'urgent' | 'ok' | 'high' | null;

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

/** Membre dont le nom RP correspond au nom écrit dans le registre (casse, accents et espaces ignorés). */
async function findMemberByName(prisma: Database, name: string) {
  const wanted = plainName(name);
  const members = (await prisma.member.findMany({ select: { id: true, rpName: true } })).filter(
    (m) => plainName(m.rpName) === wanted,
  );
  // Deux membres du même nom : on ne devine pas.
  return members.length === 1 ? (members[0]?.id ?? null) : null;
}

/**
 * Objet du registre retrouvé par son nom, casse puis accents ignorés (« Heroine » retrouve
 * « Héroïne ») ; s'il est inconnu, il est créé dans la catégorie devinée d'après son nom, sinon
 * dans « Divers » (ADR 0014).
 */
export async function findOrCreateItem(prisma: Database, name: string) {
  const exact = await prisma.item.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (exact) return exact.id;
  const all = await prisma.item.findMany({
    select: { id: true, name: true, category: true, categoryCheckedAt: true },
  });
  // même nom aux accents, au pluriel ou au « / » près (« Glock / Pistolet de combats »)
  const close = all.find((i) => sameItemName(i.name, name));
  if (close) return close.id;
  try {
    return (
      await prisma.item.create({
        // rien de sûr : Divers, plutôt que la catégorie du coffre (on y range de tout)
        data: { name, category: guessItemCategory(name, trustedItems(all)) ?? 'MISC' },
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

/**
 * Coffre du salon : créé s'il n'existe pas, renommé comme le salon tant que son nom n'a pas été
 * changé sur le site, catégorie devinée tant que personne ne l'a choisie (ADR 0013, 0014).
 */
async function ensureWarehouse(prisma: Database, channel: DiscordChannel) {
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
 * Liste des salons envoyée par le bot : chaque salon « entrepot » ou « logs_ » a son coffre, à jour.
 * Renvoie aussi les salons reliés à un coffre (y compris à la main) avec leur dernier message
 * enregistré : le bot rattrape ce qui a été posté depuis.
 */
export async function syncWarehouseChannels(prisma: Database, channels: DiscordChannel[]) {
  const warehouses = channels.filter((channel) => isWarehouseChannel(channel.name));
  for (const channel of warehouses) await ensureWarehouse(prisma, channel);
  // à chaque synchronisation du bot (démarrage, salons changés) : Divers se range tout seul
  await sortMiscItems(prisma);
  const linked = await prisma.warehouse.findMany({
    where: { discordChannelId: { in: channels.map((channel) => channel.id) } },
    select: { id: true, discordChannelId: true, registreCheckedId: true },
  });
  const warehouseChannels = [];
  for (const { id, discordChannelId, registreCheckedId } of linked) {
    if (!discordChannelId) continue;
    const last = await prisma.movement.findFirst({
      where: { warehouseId: id, discordMessageId: { not: null } },
      orderBy: { at: 'desc' },
      select: { discordMessageId: true },
    });
    warehouseChannels.push({
      id: discordChannelId,
      ...(last?.discordMessageId ? { lastMessageId: last.discordMessageId } : {}),
      ...(registreCheckedId ? { checkedMessageId: registreCheckedId } : {}),
    });
  }
  return { warehouses: warehouses.length, warehouseChannels };
}

/** Salon relu jusqu'à ce message par la vérification des coffres (ADR 0039). */
export async function markRegistreChecked(
  prisma: Database,
  input: { channelId: string; messageId: string },
) {
  const { count } = await prisma.warehouse.updateMany({
    where: { discordChannelId: input.channelId },
    data: { registreCheckedId: input.messageId },
  });
  return { saved: count > 0 };
}

/** Enregistre une ligne de registre envoyée par le bot ; une seule fois par message Discord. */
export async function recordRegistreMovement(
  prisma: Database,
  movement: RegistreMovement,
): Promise<'recorded' | 'duplicate' | 'ignored'> {
  // Un salon « entrepot » ou « logs_ » inconnu devient un coffre ; les autres salons doivent être reliés à la main.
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
  const { name, serial } = splitSerial(movement.itemName);
  if (known) {
    // déjà compté : seule l'arme est replacée (idempotent), pour reprendre le nom de qui l'a sortie
    // lors d'une vérification des coffres (ADR 0039)
    if (serial) await replaceWeapon(prisma, movement, serial, warehouse.id);
    return 'duplicate';
  }
  const [itemId, memberId] = await Promise.all([
    findOrCreateItem(prisma, name),
    findMemberByName(prisma, movement.actorName),
  ]);
  const at = new Date(movement.at);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.movement.create({
        data: {
          warehouseId: warehouse.id,
          itemId,
          memberId,
          actorName: movement.actorName,
          kind: movement.kind,
          quantity: movement.quantity,
          at,
          source: 'DISCORD',
          discordMessageId: movement.messageId,
        },
      });
      // Arme avec numéro de série : sortie au nom du membre, ou rangée dans ce coffre (ADR 0011).
      // Les armes blanches se comptent dans le Stock, sans suivi une par une.
      const tracked =
        serial &&
        (await tx.item.findUnique({ where: { id: itemId }, select: { category: true } }))
          ?.category !== 'MELEE_WEAPONS';
      if (serial && tracked) {
        await placeWeapon(tx, {
          itemId,
          serial,
          at,
          place: weaponPlace(movement, warehouse.id, memberId),
        });
      }
    });
  } catch (error) {
    if (isUniqueViolation(error)) return 'duplicate';
    throw error;
  }
  return 'recorded';
}

/** Où met l'arme un mouvement : sortie au nom de qui l'a retirée, ou rangée dans le coffre. */
function weaponPlace(movement: RegistreMovement, warehouseId: string, memberId: string | null) {
  return movement.kind === 'WITHDRAW'
    ? { warehouseId: null, holderId: memberId, holderName: movement.actorName }
    : { warehouseId, holderId: null, holderName: null };
}

/** Mouvement déjà enregistré relu : l'arme connue est replacée, rien d'autre ne change. */
async function replaceWeapon(
  prisma: Database,
  movement: RegistreMovement,
  serial: string,
  warehouseId: string,
) {
  const weapon = await prisma.weapon.findUnique({
    where: { serial },
    select: { item: { select: { category: true } } },
  });
  if (!weapon || weapon.item.category === 'MELEE_WEAPONS') return;
  const memberId = await findMemberByName(prisma, movement.actorName);
  await prisma.weapon.updateMany({
    where: { serial, OR: [{ movedAt: null }, { movedAt: { lte: new Date(movement.at) } }] },
    data: { ...weaponPlace(movement, warehouseId, memberId), movedAt: new Date(movement.at) },
  });
}

/**
 * Range ou sort une arme selon un mouvement de registre, sauf si un mouvement plus récent l'a déjà
 * placée : l'ordre d'arrivée des messages n'a pas d'importance (ADR 0014).
 */
async function placeWeapon(
  tx: Transaction,
  {
    itemId,
    serial,
    at,
    place,
  }: {
    itemId: string;
    serial: string;
    at: Date;
    place: { warehouseId: string | null; holderId: string | null; holderName: string | null };
  },
) {
  const { count } = await tx.weapon.updateMany({
    where: { serial, OR: [{ movedAt: null }, { movedAt: { lte: at } }] },
    data: { ...place, movedAt: at },
  });
  if (count > 0) return;
  const known = await tx.weapon.findUnique({ where: { serial }, select: { id: true } });
  if (!known) await tx.weapon.create({ data: { itemId, serial, ...place, movedAt: at } });
}

/** Stock calculé, somme des mouvements : la quantité d'un objet dans un coffre, et son total. */
export type Stock = {
  at(warehouseId: string, itemId: string): number;
  total(itemId: string): number;
};

/**
 * `scope` : les coffres comptés. Pour un affichage, ceux que le compte voit
 * (`visibleWarehouses`, ADR 0032) ; `{}` pour tous, seulement côté serveur.
 */
export async function readStock(
  prisma: Database,
  scope: Prisma.WarehouseWhereInput,
): Promise<Stock> {
  const groups = await prisma.movement.groupBy({
    by: ['warehouseId', 'itemId', 'kind'],
    where: { warehouse: scope },
    _sum: { quantity: true },
  });
  const byPlace = new Map<string, number>();
  const totals = new Map<string, number>();
  const add = (map: Map<string, number>, key: string, delta: number) =>
    map.set(key, (map.get(key) ?? 0) + delta);
  for (const g of groups) {
    const delta = stockDelta(g.kind, g._sum.quantity ?? 0);
    add(byPlace, `${g.warehouseId}:${g.itemId}`, delta);
    add(totals, g.itemId, delta);
  }
  return {
    at: (warehouseId, itemId) => byPlace.get(`${warehouseId}:${itemId}`) ?? 0,
    total: (itemId) => totals.get(itemId) ?? 0,
  };
}

/**
 * Range les objets de « Divers » dont le nom dit la catégorie (modèle d'arme, objets sûrs du même
 * début, mot-clé) ; les autres y restent. Lancé à chaque synchronisation du bot et par « Ranger
 * automatiquement ». Renvoie le nombre d'objets rangés.
 */
export async function sortMiscItems(prisma: Database) {
  const known = await prisma.item.findMany({
    select: { id: true, name: true, category: true, categoryCheckedAt: true },
  });
  // exemples : les objets sûrs seulement, pas ceux que le bot a pu mal ranger
  const trusted = trustedItems(known);
  const moves = known
    .filter((item) => item.category === 'MISC')
    .flatMap((item) => {
      const category = guessItemCategory(item.name, trusted);
      return category ? [prisma.item.update({ where: { id: item.id }, data: { category } })] : [];
    });
  if (moves.length > 0) await prisma.$transaction(moves);
  return moves.length;
}

/**
 * Réunit chaque groupe de doublons du catalogue en un seul objet : celui qui est rangé (pas dans
 * Divers), sinon celui qui a le plus de mouvements. Ses mouvements, lignes d'activité et armes
 * passent sur lui, ses réglages vides sont repris des doublons, puis les doublons sont supprimés
 * (les supprimer directement effacerait leurs mouvements). Renvoie le nombre d'objets supprimés.
 */
export async function mergeDuplicateItems(prisma: Database) {
  const items = await prisma.item.findMany({
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { movements: true } } },
  });
  let removed = 0;
  for (const group of duplicateItemGroups(items)) {
    const [keep, ...others] = [...group].sort(
      (a, b) =>
        Number(a.category === 'MISC') - Number(b.category === 'MISC') ||
        b._count.movements - a._count.movements,
    );
    if (!keep) continue;
    const ids = others.map((o) => o.id);
    const pick = <K extends 'urgentBelow' | 'okUpTo'>(key: K) =>
      keep[key] ?? others.find((o) => o[key] !== null)?.[key] ?? null;
    await prisma.$transaction([
      prisma.movement.updateMany({ where: { itemId: { in: ids } }, data: { itemId: keep.id } }),
      prisma.activityLine.updateMany({ where: { itemId: { in: ids } }, data: { itemId: keep.id } }),
      prisma.weapon.updateMany({ where: { itemId: { in: ids } }, data: { itemId: keep.id } }),
      prisma.item.update({
        where: { id: keep.id },
        data: {
          urgentBelow: pick('urgentBelow'),
          okUpTo: pick('okUpTo'),
          unitPrice: keep.unitPrice || others.find((o) => o.unitPrice > 0)?.unitPrice || 0,
        },
      }),
      prisma.item.deleteMany({ where: { id: { in: ids } } }),
    ]);
    removed += ids.length;
  }
  return removed;
}

/** Nouvelle photo d'un coffre : l'ancienne est supprimée avec le remplacement. */
export async function replaceWarehousePhoto(
  tx: Transaction,
  warehouse: { id: string; imageId: string | null },
  photo: { mime: string; bytes: Uint8Array<ArrayBuffer> },
) {
  const image = await tx.image.create({ data: { mime: photo.mime, data: photo.bytes } });
  await tx.warehouse.update({ where: { id: warehouse.id }, data: { imageId: image.id } });
  if (warehouse.imageId) await tx.image.delete({ where: { id: warehouse.imageId } });
}
