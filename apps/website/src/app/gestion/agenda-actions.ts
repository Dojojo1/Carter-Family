'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { nextOccurrence, REMINDER_CHOICES } from '@/server/agenda';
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
  changed('/gestion', 'layout');
  return { ok: true };
}

const answerSchema = z.object({
  eventId: idSchema,
  occurrence: z.iso.datetime(),
  answer: z.enum(['YES', 'MAYBE', 'NO']),
});

/** Présent, peut-être ou absent à la prochaine séance d'un événement famille (ADR 0040). */
export async function answerEvent(formData: FormData) {
  const { memberId } = await requireAccount();
  const parsed = answerSchema.safeParse({
    eventId: field(formData, 'eventId'),
    occurrence: field(formData, 'occurrence'),
    answer: field(formData, 'answer'),
  });
  if (!memberId || !parsed.success) return;
  const { eventId, answer } = parsed.data;
  const prisma = requireDatabase();
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { scope: true, startsAt: true, repeatWeekly: true },
  });
  if (event?.scope !== 'FAMILY') return;
  // page restée ouverte : la séance affichée est passée, la réponse ne vaut pas pour la suivante
  const occurrence = nextOccurrence(event.startsAt, event.repeatWeekly);
  if (occurrence?.toISOString() !== parsed.data.occurrence) return;
  await prisma.eventReply.upsert({
    where: { eventId_memberId_occurrence: { eventId, memberId, occurrence } },
    create: { eventId, memberId, occurrence, answer },
    update: { answer },
  });
  changed('/gestion', 'layout');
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
  changed('/gestion', 'layout');
}
