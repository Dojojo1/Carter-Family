'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { ActivityKind, MoneyKind } from '@/server/database-helpers';
import type { FormState } from '@/app/gestion/actions';
import { ACTIVITY_LABELS } from '@/config/management-labels';
import { amountSchema, field, fields, firstIssue, idSchema, text } from '@/server/form-data';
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

  const at = fromParisInput(field(formData, 'at'));
  if (!at) return { error: 'Date invalide.' };
  if (at.getTime() > Date.now() + 3600 * 1000) return { error: 'La date est dans le futur.' };

  const prisma = requireDatabase();
  const participantIds = [...new Set(fields(formData, 'participants'))].slice(0, 50);
  const read = readLines(formData);
  if ('error' in read) return { error: read.error };
  const { lines } = read;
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
  if (participantIds.length === 0 && lines.length === 0)
    return { error: 'Ajoute au moins un participant ou un objet.' };

  const purchase = activity.kind === 'TRANSACTION' && activity.purchase;
  const title = [ACTIVITY_LABELS[activity.kind], purchase ? 'achat' : null, activity.label || null]
    .filter(Boolean)
    .join(' · ');

  await prisma.activity.create({
    data: {
      kind: activity.kind,
      at,
      label: activity.label,
      note: activity.note,
      amount: activity.amount,
      createdById: account.id,
      participants: { create: participantIds.map((memberId) => ({ memberId })) },
      // Un achat fait rentrer les objets : ils ne justifient aucune sortie.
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
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Supprimer une déclaration : son auteur, ou un compte qui traite les écarts. */
export async function deleteActivity(formData: FormData) {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const activity = await prisma.activity.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
    select: { id: true, createdById: true },
  });
  if (!activity) return;
  if (activity.createdById !== account.id && !can(account, 'justifications.manage')) return;
  await prisma.activity.delete({ where: { id: activity.id } });
  revalidatePath('/gestion', 'layout');
}
