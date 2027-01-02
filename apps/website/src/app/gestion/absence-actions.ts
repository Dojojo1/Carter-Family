'use server';

import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { dayDate, endedEarly, parisDay } from '@/server/absences';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { changed } from '@/server/live';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

const absenceSchema = z
  .object({
    startsOn: z.iso.date('Premier jour invalide.'),
    endsOn: z.iso.date('Dernier jour invalide.'),
    reason: text(300),
  })
  .refine((a) => a.startsOn <= a.endsOn, 'Le dernier jour doit venir après le premier.');

/** Son absence, ou celle d'un membre avec le droit de modifier les membres (ADR 0040). */
export async function addAbsence(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount();
  const memberId = idSchema.parse(field(formData, 'memberId'));
  const manager = can(account, 'members.edit');
  if (account.memberId !== memberId && !manager)
    return { error: 'Tu ne peux déclarer que ta propre absence.' };
  const parsed = absenceSchema.safeParse({
    startsOn: field(formData, 'startsOn'),
    endsOn: field(formData, 'endsOn'),
    reason: field(formData, 'reason'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  // Après coup, une absence effacerait un quota manqué : seul un chef peut le faire.
  if (!manager && parsed.data.startsOn < parisDay())
    return { error: 'Cette date est passée : demande à un chef de noter l’absence.' };
  const startsOn = dayDate(parsed.data.startsOn);
  const endsOn = dayDate(parsed.data.endsOn);
  const prisma = requireDatabase();
  const overlap = await prisma.absence.findFirst({
    where: { memberId, startsOn: { lte: endsOn }, endsOn: { gte: startsOn } },
    select: { id: true },
  });
  if (overlap) return { error: 'Une absence est déjà notée sur ces jours.' };
  await prisma.absence.create({
    data: { memberId, startsOn, endsOn, reason: parsed.data.reason },
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Absence que ce compte peut changer : la sienne, ou toutes avec le droit sur les membres. */
async function ownAbsence(formData: FormData) {
  const account = await requireAccount();
  const absence = await requireDatabase().absence.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  if (!absence) return null;
  const manager = can(account, 'members.edit');
  return manager || absence.memberId === account.memberId ? { absence, manager } : null;
}

/** « De retour » : l'absence en cours s'arrête hier ; commencée aujourd'hui, elle est retirée. */
export async function endAbsence(formData: FormData) {
  const found = await ownAbsence(formData);
  if (!found || found.absence.endsOn < dayDate(parisDay())) return;
  const { id, startsOn } = found.absence;
  const endsOn = endedEarly(startsOn);
  const { absence } = requireDatabase();
  if (endsOn) await absence.update({ where: { id }, data: { endsOn } });
  else await absence.delete({ where: { id } });
  changed('/gestion', 'layout');
}

/** Un membre retire une absence à venir ; une absence commencée ne s'efface que par un chef. */
export async function removeAbsence(formData: FormData) {
  const found = await ownAbsence(formData);
  if (!found || (!found.manager && found.absence.startsOn <= dayDate(parisDay()))) return;
  await requireDatabase().absence.delete({ where: { id: found.absence.id } });
  changed('/gestion', 'layout');
}
