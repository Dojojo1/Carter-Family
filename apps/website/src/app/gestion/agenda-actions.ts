'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { REMINDER_CHOICES } from '@/server/agenda';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { fromParisInput } from '@/server/week';

const eventSchema = z.object({
  title: text(100).min(1, 'Titre obligatoire.'),
  description: text(1000),
  scope: z.enum(['PERSONAL', 'FAMILY']),
  remindMinutes: z.coerce
    .number()
    .refine((v) => REMINDER_CHOICES.some((c) => c.value === v), 'Rappel invalide.'),
  repeatWeekly: z.boolean(),
});

export async function createEvent(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount();
  const parsed = eventSchema.safeParse({
    title: field(formData, 'title'),
    description: field(formData, 'description'),
    scope: field(formData, 'scope'),
    remindMinutes: field(formData, 'remindMinutes') || '60',
    repeatWeekly: field(formData, 'repeatWeekly') === 'on',
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (parsed.data.scope === 'FAMILY' && !can(account, 'agenda.family'))
    return { error: 'Ton grade ne peut pas créer d’événement famille.' };
  const startsAt = fromParisInput(field(formData, 'startsAt'));
  if (!startsAt) return { error: 'Date invalide.' };
  await requireDatabase().event.create({ data: { ...parsed.data, startsAt, ownerId: account.id } });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Son propre événement, ou un événement famille avec le droit correspondant. */
export async function deleteEvent(formData: FormData) {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const event = await prisma.event.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
    select: { id: true, ownerId: true, scope: true },
  });
  if (!event) return;
  const allowed =
    event.ownerId === account.id || (event.scope === 'FAMILY' && can(account, 'agenda.family'));
  if (!allowed) return;
  await prisma.event.delete({ where: { id: event.id } });
  revalidatePath('/gestion', 'layout');
}
