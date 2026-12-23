'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { changed } from '@/server/live';
import { z } from 'zod';
import { ItemCategory } from '@/server/database-helpers';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import {
  field,
  fields,
  firstIssue,
  idSchema,
  optionalInt,
  quantitySchema,
  text,
} from '@/server/form-data';
import { readImageUpload } from '@/server/images';
import { CATEGORY_LABELS } from '@/config/management-labels';
import { requireAccount, requireDatabase } from '@/server/session';
import {
  guessItemCategory,
  itemsToCheck,
  sameItemName,
  trustedItems,
} from '@/server/item-category';
import {
  findOrCreateItem,
  mergeDuplicateItems,
  readStock,
  replaceWarehousePhoto,
} from '@/server/stock';
import {
  canSeeWarehouse,
  findVisibleWarehouse,
  visibleWarehouses,
} from '@/server/warehouse-access';
import { fromParisInput } from '@/server/week';

const done = (): FormState => {
  changed('/gestion', 'layout');
  return { ok: true };
};

// ───────── Objets ─────────

const itemSchema = z.object({
  name: text(80).min(1, 'Nom de l’objet obligatoire.'),
  category: z.enum(ItemCategory),
  unitPrice: z.coerce.number().int().min(0, 'Prix invalide.').max(1_000_000_000),
});

function readItem(formData: FormData) {
  const parsed = itemSchema.safeParse({
    name: field(formData, 'name'),
    category: field(formData, 'category'),
    unitPrice: field(formData, 'unitPrice') || '0',
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const urgentBelow = optionalInt(field(formData, 'urgentBelow'));
  const okUpTo = optionalInt(field(formData, 'okUpTo'));
  if (urgentBelow !== null && okUpTo !== null && okUpTo < urgentBelow)
    return { error: 'Le seuil « trop » doit être au-dessus du seuil « urgent ».' };
  // enregistré par quelqu'un : la catégorie est validée (vérification automatique, ADR 0034)
  return { data: { ...parsed.data, urgentBelow, okUpTo, categoryCheckedAt: new Date() } };
}

export async function saveItem(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('stock.manage');
  const item = readItem(formData);
  if (!item.data) return { error: item.error };
  const id = field(formData, 'id');
  const prisma = requireDatabase();
  // « H 47 » à côté de « H-47 » : un doublon, que le registre ne saurait pas départager.
  const others = await prisma.item.findMany({
    where: id ? { id: { not: id } } : {},
    select: { name: true, category: true },
  });
  const twin = others.find((other) => sameItemName(other.name, item.data.name));
  if (twin)
    return {
      error: `« ${twin.name} » existe déjà (${CATEGORY_LABELS[twin.category]}) : modifie-le plutôt.`,
    };
  try {
    if (id) await prisma.item.update({ where: { id: idSchema.parse(id) }, data: item.data });
    else await prisma.item.create({ data: item.data });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Un objet porte déjà ce nom.' };
    throw error;
  }
  return done();
}

/** Range les objets de « Divers » dont la catégorie se devine ; les autres y restent. */
export async function sortMiscItems(): Promise<FormState> {
  await requireAccount('stock.manage');
  const prisma = requireDatabase();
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
  if (moves.length === 0)
    return { error: 'Aucun objet de Divers ne se devine : range-les à la main.' };
  await prisma.$transaction(moves);
  return done();
}

/** Réunit les doublons du catalogue (mouvements gardés), voir `mergeDuplicateItems`. */
export async function mergeItems(): Promise<FormState> {
  await requireAccount('stock.manage');
  const removed = await mergeDuplicateItems(requireDatabase());
  if (removed === 0) return { error: 'Aucun doublon à réunir.' };
  return done();
}

/** Vérification automatique : « C'est bon » garde la catégorie, sinon la catégorie proposée. */
export async function checkItem(formData: FormData) {
  await requireAccount('stock.manage');
  const id = idSchema.parse(field(formData, 'id'));
  const category = z
    .enum(ItemCategory)
    .optional()
    .parse(field(formData, 'category') || undefined);
  await requireDatabase().item.update({
    where: { id },
    data: { categoryCheckedAt: new Date(), ...(category ? { category } : {}) },
  });
  changed('/gestion', 'layout');
}

/** Vérification automatique : chaque objet signalé passe dans la catégorie proposée. */
export async function applyItemChecks(): Promise<FormState> {
  await requireAccount('stock.manage');
  const prisma = requireDatabase();
  const items = await prisma.item.findMany({
    select: { id: true, name: true, category: true, categoryCheckedAt: true },
  });
  const checks = itemsToCheck(items);
  if (checks.length === 0) return { error: 'Rien à vérifier.' };
  const now = new Date();
  await prisma.$transaction(
    checks.map(({ item, suggestion }) =>
      prisma.item.update({
        where: { id: item.id },
        data: { category: suggestion, categoryCheckedAt: now },
      }),
    ),
  );
  return done();
}

export async function deleteItem(formData: FormData) {
  await requireAccount('stock.manage');
  await requireDatabase().item.delete({ where: { id: idSchema.parse(field(formData, 'id')) } });
  changed('/gestion', 'layout');
}

// ───────── Entrepôts ─────────

export async function saveWarehouse(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const name = text(60).min(1, 'Nom de l’entrepôt obligatoire.').safeParse(field(formData, 'name'));
  if (!name.success) return { error: firstIssue(name.error) };
  const channel = field(formData, 'discordChannelId').trim();
  if (channel && !discordSnowflakeSchema.safeParse(channel).success)
    return { error: 'Identifiant de salon invalide (17 à 20 chiffres).' };
  const category = z
    .enum(ItemCategory)
    .optional()
    .safeParse(field(formData, 'category') || undefined);
  if (!category.success) return { error: 'Catégorie invalide.' };
  const photo = await readImageUpload(formData, 'photo');
  if (photo && 'error' in photo) return photo;
  const prisma = requireDatabase();
  // Grades qui voient le coffre (ADR 0032) : rien coché = tout le monde ; seuls les grades existants.
  const asked = formData
    .getAll('allowedGradeIds')
    .filter((v): v is string => typeof v === 'string');
  const allowedGradeIds = asked.length
    ? (
        await prisma.grade.findMany({
          where: { id: { in: asked.slice(0, 50) } },
          select: { id: true },
        })
      ).map((g) => g.id)
    : [];
  if (!canSeeWarehouse(account, { allowedGradeIds }))
    return { error: 'Coche aussi ton grade, sinon tu ne verras plus ce coffre.' };
  const data = {
    name: name.data,
    discordChannelId: channel || null,
    category: category.data ?? null,
    allowedGradeIds,
  };
  const id = field(formData, 'id');
  if (id && !(await findVisibleWarehouse(prisma, account, idSchema.parse(id))))
    return { error: 'Ce coffre n’existe plus.' };
  try {
    await prisma.$transaction(async (tx) => {
      // Un nom changé ici n'est plus suivi sur le salon Discord (ADR 0014).
      const before = id
        ? await tx.warehouse.findUnique({ where: { id: idSchema.parse(id) } })
        : null;
      const saved = before
        ? await tx.warehouse.update({
            where: { id: before.id },
            data: { ...data, ...(before.name !== data.name ? { nameFromDiscord: false } : {}) },
          })
        : await tx.warehouse.create({ data });
      if (photo) await replaceWarehousePhoto(tx, saved, photo);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Ce nom ou ce salon est déjà utilisé.' };
    throw error;
  }
  return done();
}

/** Photo de l'emplacement d'un coffre, mise directement depuis sa vue. */
export async function setWarehousePhoto(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const id = idSchema.parse(field(formData, 'warehouseId'));
  const photo = await readImageUpload(formData, 'photo');
  if (!photo) return { error: 'Choisis une photo.' };
  if ('error' in photo) return photo;
  const prisma = requireDatabase();
  const found = await prisma.$transaction(async (tx) => {
    const warehouse = await tx.warehouse.findFirst({
      where: { AND: [{ id }, visibleWarehouses(account)] },
      select: { id: true, imageId: true },
    });
    if (warehouse) await replaceWarehousePhoto(tx, warehouse, photo);
    return Boolean(warehouse);
  });
  if (!found) return { error: 'Ce coffre n’existe plus.' };
  return done();
}

export async function deleteWarehouse(formData: FormData) {
  const account = await requireAccount('stock.manage');
  const prisma = requireDatabase();
  const visible = await findVisibleWarehouse(
    prisma,
    account,
    idSchema.parse(field(formData, 'id')),
  );
  if (!visible) return;
  const removed = await prisma.warehouse.delete({ where: { id: visible.id } });
  if (removed.imageId) await prisma.image.delete({ where: { id: removed.imageId } });
  changed('/gestion', 'layout');
}

/** Seuil d'alerte d'un objet, réglé directement depuis les alertes (vide = pas d'alerte). */
export async function setThreshold(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('stock.manage');
  const raw = field(formData, 'urgentBelow');
  const urgentBelow = optionalInt(raw, 1_000_000);
  if (raw.trim() !== '' && urgentBelow === null) return { error: 'Seuil invalide.' };
  const prisma = requireDatabase();
  const item = await prisma.item.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  if (!item) return { error: 'Objet introuvable.' };
  if (urgentBelow !== null && item.okUpTo !== null && item.okUpTo < urgentBelow)
    return { error: `Le seuil doit rester sous ${item.okUpTo} (seuil « trop »).` };
  await prisma.item.update({ where: { id: item.id }, data: { urgentBelow } });
  return done();
}

// ───────── Mouvements ─────────

/** Ligne ajoutée à la main (registre manqué par le bot, entrepôt sans salon). */
export async function addMovement(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const prisma = requireDatabase();
  const kind = z.enum(['WITHDRAW', 'DEPOSIT']).safeParse(field(formData, 'kind'));
  const quantity = quantitySchema.safeParse(field(formData, 'quantity'));
  if (!kind.success) return { error: 'Choisis retrait ou dépôt.' };
  if (!quantity.success) return { error: 'Quantité invalide.' };
  const at = field(formData, 'at') ? fromParisInput(field(formData, 'at')) : new Date();
  if (!at) return { error: 'Date invalide.' };
  const [warehouse, item, member] = await Promise.all([
    findVisibleWarehouse(prisma, account, field(formData, 'warehouseId')),
    prisma.item.findUnique({ where: { id: field(formData, 'itemId') } }),
    prisma.member.findUnique({ where: { id: field(formData, 'memberId') } }),
  ]);
  if (!warehouse || !item || !member) return { error: 'Choisis l’entrepôt, l’objet et le membre.' };
  await prisma.movement.create({
    data: {
      warehouseId: warehouse.id,
      itemId: item.id,
      memberId: member.id,
      actorName: member.rpName,
      kind: kind.data,
      quantity: quantity.data,
      at,
    },
  });
  return done();
}

/** Inventaire : on saisit le nombre réellement présent, l'écart devient une correction. */
export async function setInventory(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const prisma = requireDatabase();
  const real = z.coerce.number().int().min(0).max(1_000_000).safeParse(field(formData, 'count'));
  if (!real.success || field(formData, 'count') === '') return { error: 'Quantité invalide.' };
  const [warehouse, item] = await Promise.all([
    findVisibleWarehouse(prisma, account, field(formData, 'warehouseId')),
    prisma.item.findUnique({ where: { id: field(formData, 'itemId') } }),
  ]);
  if (!warehouse || !item) return { error: 'Choisis l’entrepôt et l’objet.' };
  const current = (await readStock(prisma, { id: warehouse.id })).at(warehouse.id, item.id);
  const delta = real.data - current;
  if (delta === 0) return { ok: true };
  await prisma.movement.create({
    data: {
      warehouseId: warehouse.id,
      itemId: item.id,
      actorName: account.username,
      kind: 'ADJUST',
      quantity: delta,
      at: new Date(),
    },
  });
  return done();
}

const countSchema = z.coerce.number().int().min(0).max(1_000_000);
/** Ligne « nouvel objet » du recomptage : jusqu'à 5 à la fois. */
const NEW_ROWS = 5;

/**
 * Recomptage de tout un coffre : chaque quantité saisie remplace le stock calculé (l'écart devient
 * une correction). Une case vide ne change rien. Un nom inconnu ajoute l'objet au catalogue (catégorie
 * devinée d'après son nom, sinon Divers).
 */
export async function recountWarehouse(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const prisma = requireDatabase();
  const warehouse = await findVisibleWarehouse(
    prisma,
    account,
    idSchema.parse(field(formData, 'warehouseId')),
  );
  if (!warehouse) return { error: 'Coffre introuvable.' };

  const counts = new Map<string, number>();
  const ids = fields(formData, 'itemId').filter((id) => idSchema.safeParse(id).success);
  const known = await prisma.item.findMany({ where: { id: { in: ids } }, select: { id: true } });
  for (const { id } of known) {
    const raw = field(formData, `count-${id}`);
    if (raw.trim() === '') continue;
    const real = countSchema.safeParse(raw);
    if (!real.success) return { error: 'Une quantité est invalide.' };
    counts.set(id, real.data);
  }
  const newNames = fields(formData, 'newName').slice(0, NEW_ROWS);
  const newCounts = fields(formData, 'newCount');
  const fresh: { name: string; count: number }[] = [];
  for (const [i, rawName] of newNames.entries()) {
    const name = text(80).safeParse(rawName);
    if (!name.success) return { error: firstIssue(name.error) };
    if (name.data === '') continue;
    const real = countSchema.safeParse(newCounts[i] ?? '');
    if (!real.success || (newCounts[i] ?? '').trim() === '')
      return { error: `Quantité manquante pour « ${name.data} ».` };
    fresh.push({ name: name.data, count: real.data });
  }
  for (const { name, count } of fresh) counts.set(await findOrCreateItem(prisma, name), count);
  if (counts.size === 0) return { error: 'Aucune quantité saisie.' };

  const stock = await readStock(prisma, { id: warehouse.id });
  const at = new Date();
  const adjustments = [...counts]
    .map(([itemId, real]) => ({ itemId, delta: real - stock.at(warehouse.id, itemId) }))
    .filter(({ delta }) => delta !== 0);
  if (adjustments.length > 0)
    await prisma.movement.createMany({
      data: adjustments.map(({ itemId, delta }) => ({
        warehouseId: warehouse.id,
        itemId,
        actorName: account.username,
        kind: 'ADJUST' as const,
        quantity: delta,
        at,
      })),
    });
  return done();
}

export async function deleteMovement(formData: FormData) {
  const account = await requireAccount('stock.manage');
  // un mouvement d'un coffre caché n'existe pas pour ce compte (ADR 0032)
  await requireDatabase().movement.deleteMany({
    where: {
      id: idSchema.parse(field(formData, 'id')),
      warehouse: visibleWarehouses(account),
    },
  });
  changed('/gestion', 'layout');
}
