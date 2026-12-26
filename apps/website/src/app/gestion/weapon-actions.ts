'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';
import { WEAPON_CATEGORIES } from '@/config/management-labels';
import { WEAPON_MODELS } from '@/config/weapon-models';
import { isGenericWeaponName } from '@/server/item-category';
import { requestOnce } from '@/server/one-shot';
import { findOrCreateItem } from '@/server/stock';
import { findVisibleWarehouse, visibleWeapons } from '@/server/warehouse-access';

/** Où est l'arme : `w:<id>` dans un coffre, `out` sortie. */
const weaponSchema = z.object({
  itemId: idSchema.min(1, 'Choisis le modèle.'),
  serial: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([A-Z0-9-]{4,24})?$/, 'Numéro de série : 4 à 24 lettres ou chiffres.'),
  place: z.string().regex(/^(out|w:.{1,64})$/, 'Indique où est l’arme.'),
  holderId: z.string().max(64),
  ownerId: z.string().max(64),
  note: text(300),
});

/** Ajouter ou modifier une arme (numéro, coffre ou membre qui l'a, propriétaire). */
export async function saveWeapon(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const parsed = weaponSchema.safeParse({
    itemId: field(formData, 'itemId'),
    serial: field(formData, 'serial'),
    place: field(formData, 'place'),
    holderId: field(formData, 'holderId'),
    ownerId: field(formData, 'ownerId'),
    note: field(formData, 'note'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const w = parsed.data;
  const out = w.place === 'out';
  const warehouseId = out ? null : w.place.slice(2);
  const holderId = out ? w.holderId || null : null;
  const ownerId = w.ownerId || null;

  const prisma = requireDatabase();
  // Toutes les références doivent exister : jamais d'identifiant venu du navigateur sans contrôle.
  const memberIds = [holderId, ownerId].filter((v): v is string => v !== null);
  const [item, warehouse, members] = await Promise.all([
    prisma.item.findUnique({ where: { id: w.itemId }, select: { id: true } }),
    warehouseId ? findVisibleWarehouse(prisma, account, warehouseId) : null,
    prisma.member.count({ where: { id: { in: memberIds } } }),
  ]);
  if (!item || (warehouseId && !warehouse) || members !== new Set(memberIds).size)
    return { error: 'Un modèle, un coffre ou un membre n’existe plus. Recharge la page.' };

  const data = {
    itemId: w.itemId,
    serial: w.serial || null,
    warehouseId,
    holderId,
    // au coffre, ou un membre choisi : le nom lu dans le registre ne sert plus ; sinon il reste
    ...(out && !holderId ? {} : { holderName: null }),
    ownerId,
    note: w.note,
    // Placée à la main maintenant : un mouvement de registre plus ancien ne la déplacera plus.
    movedAt: new Date(),
  };
  const id = field(formData, 'id');
  try {
    if (id) {
      const { count } = await prisma.weapon.updateMany({
        where: { AND: [{ id: idSchema.parse(id) }, visibleWeapons(account)] },
        data,
      });
      if (count === 0) return { error: 'Cette arme n’existe plus. Recharge la page.' };
    } else await prisma.weapon.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Une arme porte déjà ce numéro de série.' };
    throw error;
  }
  changed('/gestion/armes');
  return { ok: true };
}

export async function deleteWeapon(formData: FormData) {
  const account = await requireAccount('stock.manage');
  await requireDatabase().weapon.deleteMany({
    where: { AND: [{ id: idSchema.parse(field(formData, 'id')) }, visibleWeapons(account)] },
  });
  changed('/gestion/armes');
}

/**
 * Donne son vrai modèle à une arme arrivée des registres sous un nom générique (« Pistolet ») :
 * un modèle du Catalogue ou de la liste de la famille, créé au besoin. Les registres la déplacent
 * ensuite sans toucher à son modèle.
 */
export async function setWeaponModel(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('stock.manage');
  const id = idSchema.parse(field(formData, 'id'));
  const name = z.string().trim().max(80).parse(field(formData, 'model'));
  if (!name || isGenericWeaponName(name)) return { error: 'Choisis le modèle.' };
  const prisma = requireDatabase();
  const weaponItems = await prisma.item.findMany({
    where: { category: { in: [...WEAPON_CATEGORIES] } },
    select: { name: true },
  });
  const known =
    weaponItems.some((i) => i.name === name) || WEAPON_MODELS.some((m) => m.name === name);
  if (!known) return { error: 'Modèle inconnu.' };
  const itemId = await findOrCreateItem(prisma, name);
  const { count } = await prisma.weapon.updateMany({
    where: { AND: [{ id }, visibleWeapons(account)] },
    data: { itemId },
  });
  if (count === 0) return { error: 'Cette arme n’existe plus.' };
  changed('/gestion/armes');
  return { ok: true };
}

/** « Relire les registres » : le bot relit tous les salons registre à son prochain passage (ADR 0039). */
export async function rereadRegistres(): Promise<FormState> {
  await requireAccount('stock.manage');
  await requestOnce(requireDatabase(), 'registres', new Date().toISOString());
  changed('/gestion/armes');
  return { ok: true };
}
