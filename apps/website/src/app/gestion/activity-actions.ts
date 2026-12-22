'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { changed } from '@/server/live';
import { z } from 'zod';
import { ActivityKind, MoneyKind } from '@/server/database-helpers';
import type { FormState } from '@/app/gestion/form-state';
import { ACTIVITY_LABELS, HEIST_MAX_PEOPLE } from '@/config/management-labels';
import { amountSchema, field, fields, firstIssue, idSchema, text } from '@/server/form-data';
import { NOTING_FOR_COOKIE, NOTING_FOR_SECONDS, notingFor } from '@/server/noting-for';
import { findOrCreateNamed } from '@/server/crews';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { fromParisInput } from '@/server/week';

const activitySchema = z.object({
  kind: z.enum(ActivityKind, 'Choisis le type d’activité.'),
  label: text(80),
  note: text(1000),
  amount: amountSchema,
  money: z.enum(MoneyKind),
  /** Transac : vente (argent qui rentre) ou achat (argent qui sort, objets qui rentrent). */
  purchase: z.boolean(),
});

const MAX_LINES = 60;

/** Lignes d'objets envoyées par le formulaire (tableaux parallèles). */
function readLines(formData: FormData) {
  const items = fields(formData, 'lineItem');
  const members = fields(formData, 'lineMember');
  const quantities = fields(formData, 'lineQty');
  const produced = fields(formData, 'lineProduced');
  const lines = [];
  for (let i = 0; i < Math.min(items.length, MAX_LINES); i++) {
    const filled = Boolean(items[i] || quantities[i] || members[i]);
    if (!filled) continue;
    const quantity = Number(quantities[i]);
    if (!items[i]) return { error: 'Choisis l’objet sur chaque ligne remplie.' };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000)
      return { error: 'Indique une quantité (nombre entier) sur chaque ligne d’objet.' };
    lines.push({
      itemId: items[i] ?? '',
      memberId: members[i] || null,
      quantity,
      produced: produced[i] === '1',
    });
  }
  return { lines };
}

export async function declareActivity(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount();
  const parsed = activitySchema.safeParse({
    kind: field(formData, 'kind'),
    label: field(formData, 'label'),
    note: field(formData, 'note'),
    amount: field(formData, 'amount') || '0',
    money: field(formData, 'money') || 'DIRTY',
    purchase: field(formData, 'purchase') === '1',
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const activity = parsed.data;
  const allowed =
    activity.kind === 'TRANSACTION'
      ? can(account, 'transactions.declare')
      : can(account, 'activities.declare');
  if (!allowed) return { error: 'Ton grade ne peut pas déclarer ce type d’activité.' };
  // Une transac se fait toujours avec un groupe, retrouvé ou créé à son nom (ADR 0027).
  const crewName = text(60).safeParse(field(formData, 'crew'));
  if (!crewName.success) return { error: firstIssue(crewName.error) };
  if (activity.kind === 'TRANSACTION' && !crewName.data)
    return { error: 'Indique avec quel groupe.' };

  // Sans date fournie, l'action date de maintenant.
  const atInput = field(formData, 'at');
  const at = atInput ? fromParisInput(atInput) : new Date();
  if (!at) return { error: 'Date invalide.' };
  if (at.getTime() > Date.now() + 3600 * 1000) return { error: 'La date est dans le futur.' };

  const prisma = requireDatabase();
  // Le membre qui a fait l'action en fait partie (celui qui note, ou celui pour qui un
  // propriétaire note, ADR 0026) ; les objets sans membre sont les siens.
  const doerId = (await notingFor(prisma, account))?.id ?? account.memberId;
  const participantIds = [
    ...new Set([...(doerId ? [doerId] : []), ...fields(formData, 'participants')]),
  ].slice(0, 50);
  const read = readLines(formData);
  if ('error' in read) return { error: read.error };
  const lines = read.lines.map((l) => ({ ...l, memberId: l.memberId ?? doerId ?? null }));
  // Toutes les références doivent exister : jamais d'identifiant venu du navigateur sans contrôle.
  const [members, items] = await Promise.all([
    prisma.member.findMany({
      where: { id: { in: [...participantIds, ...lines.flatMap((l) => l.memberId ?? [])] } },
      select: { id: true },
    }),
    prisma.item.findMany({
      where: { id: { in: lines.map((l) => l.itemId) } },
      select: { id: true },
    }),
  ]);
  const memberIds = new Set(members.map((m) => m.id));
  const itemIds = new Set(items.map((i) => i.id));
  if (participantIds.some((id) => !memberIds.has(id)) || lines.some((l) => !itemIds.has(l.itemId)))
    return { error: 'Un membre ou un objet n’existe plus. Recharge la page.' };
  if (lines.some((l) => l.memberId && !memberIds.has(l.memberId)))
    return { error: 'Un membre n’existe plus. Recharge la page.' };
  if (activity.kind === 'HEIST' && participantIds.length > HEIST_MAX_PEOPLE)
    return { error: `Un braquage se fait à ${HEIST_MAX_PEOPLE} au plus.` };
  if (participantIds.length === 0 && lines.length === 0)
    return { error: 'Ajoute au moins un participant ou un objet.' };

  const purchase = activity.kind === 'TRANSACTION' && activity.purchase;
  // Le groupe et l'action s'enregistrent ensemble : pas de groupe créé pour une action refusée.
  const created = await prisma.$transaction(async (tx) => {
    const crew =
      activity.kind === 'TRANSACTION' ? await findOrCreateNamed(tx, 'crew', crewName.data) : null;
    const label = crew?.name ?? activity.label;
    const title = [ACTIVITY_LABELS[activity.kind], purchase ? 'achat' : null, label || null]
      .filter(Boolean)
      .join(' · ');
    return tx.activity.create({
      data: {
        kind: activity.kind,
        at,
        label,
        crewId: crew?.id ?? null,
        note: activity.note,
        amount: activity.amount,
        createdById: account.id,
        participants: { create: participantIds.map((memberId) => ({ memberId })) },
        // Un achat fait rentrer les objets.
        lines: { create: lines.map((l) => ({ ...l, produced: l.produced || purchase })) },
        ...(activity.amount > 0 && {
          ledger: {
            create: {
              kind: purchase ? 'EXPENSE' : 'INCOME',
              at,
              label: title,
              amount: activity.amount,
              money: activity.money,
              createdById: account.id,
            },
          },
        }),
      },
      select: { id: true },
    });
  });
  changed('/gestion', 'layout');
  return { ok: true, id: created.id };
}

/** Supprimer une déclaration : son auteur, ou un grade qui écrit en comptabilité. */
export async function deleteActivity(formData: FormData) {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const activity = await prisma.activity.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
    select: { id: true, createdById: true },
  });
  if (!activity) return;
  if (activity.createdById !== account.id && !can(account, 'accounting.manage')) return;
  await prisma.activity.delete({ where: { id: activity.id } });
  changed('/gestion', 'layout');
}

/**
 * Propriétaires (ADR 0026) : choisir pour qui noter les actions, ou revenir à soi (membre vide).
 * Le choix reste actif 12 h ; on revient ensuite sur Mes actions ou Braquages.
 */
export async function chooseNotingFor(formData: FormData) {
  const account = await requireAccount();
  if (!account.isOwner) return;
  const member = idSchema.safeParse(field(formData, 'member'));
  const jar = await cookies();
  const self = field(formData, 'self') === '1' || !member.success;
  if (self || member.data === account.memberId)
    jar.delete({ name: NOTING_FOR_COOKIE, path: '/gestion' });
  else
    jar.set(NOTING_FOR_COOKIE, member.data, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/gestion',
      maxAge: NOTING_FOR_SECONDS,
    });
  redirect(field(formData, 'to') === 'braquages' ? '/gestion/braquages' : '/gestion/activites');
}
