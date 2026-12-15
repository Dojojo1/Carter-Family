'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';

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
  await requireAccount('stock.manage');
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
    warehouseId
      ? prisma.warehouse.findUnique({ where: { id: warehouseId }, select: { id: true } })
      : null,
    prisma.member.count({ where: { id: { in: memberIds } } }),
  ]);
  if (!item || (warehouseId && !warehouse) || members !== new Set(memberIds).size)
    return { error: 'Un modèle, un coffre ou un membre n’existe plus. Recharge la page.' };

  const data = {
    itemId: w.itemId,
    serial: w.serial || null,
    warehouseId,
    holderId,
    ownerId,
    note: w.note,
    // Placée à la main maintenant : un mouvement de registre plus ancien ne la déplacera plus.
    movedAt: new Date(),
  };
  const id = field(formData, 'id');
  try {
    if (id) await prisma.weapon.update({ where: { id: idSchema.parse(id) }, data });
    else await prisma.weapon.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Une arme porte déjà ce numéro de série.' };
    throw error;
  }
  revalidatePath('/gestion/armes');
  return { ok: true };
}

export async function deleteWeapon(formData: FormData) {
  await requireAccount('stock.manage');
  await requireDatabase().weapon.deleteMany({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  revalidatePath('/gestion/armes');
}
