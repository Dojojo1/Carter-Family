'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { MoneyKind } from '@/server/database-helpers';
import type { FormState } from '@/app/gestion/form-state';
import { amountSchema, field, firstIssue, idSchema, text } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';
import { fromParisInput } from '@/server/week';

const positive = amountSchema.refine((v) => v > 0, 'Montant obligatoire.');

function readDate(formData: FormData) {
  return field(formData, 'at') ? fromParisInput(field(formData, 'at')) : new Date();
}

/** Entrée ou sortie d'argent déclarée à la main (achat, dépense, don…). */
export async function addLedgerEntry(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('accounting.manage');
  const parsed = z
    .object({
      kind: z.enum(['INCOME', 'EXPENSE']),
      label: text(120).min(1, 'Libellé obligatoire.'),
      amount: positive,
      money: z.enum(MoneyKind),
    })
    .safeParse({
      kind: field(formData, 'kind'),
      label: field(formData, 'label'),
      amount: field(formData, 'amount'),
      money: field(formData, 'money'),
    });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const at = readDate(formData);
  if (!at) return { error: 'Date invalide.' };
  await requireDatabase().ledgerEntry.create({
    data: { ...parsed.data, at, createdById: account.id },
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Blanchiment : argent sale donné, argent propre reçu ; le taux se calcule tout seul. */
export async function addLaundering(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('accounting.manage');
  const dirty = positive.safeParse(field(formData, 'amount'));
  const clean = amountSchema.safeParse(field(formData, 'cleanAmount'));
  if (!dirty.success) return { error: 'Argent sale donné : montant obligatoire.' };
  if (!clean.success) return { error: 'Argent propre reçu : montant invalide.' };
  if (clean.data > dirty.data)
    return { error: 'On ne reçoit pas plus de propre que de sale donné.' };
  const at = readDate(formData);
  if (!at) return { error: 'Date invalide.' };
  const label = text(120).parse(field(formData, 'label')) || 'Blanchiment';
  await requireDatabase().ledgerEntry.create({
    data: {
      kind: 'LAUNDERING',
      label,
      amount: dirty.data,
      cleanAmount: clean.data,
      money: 'DIRTY',
      at,
      createdById: account.id,
    },
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Les écritures nées d'une activité se suppriment avec l'activité, pas ici. */
export async function deleteLedgerEntry(formData: FormData) {
  await requireAccount('accounting.manage');
  await requireDatabase().ledgerEntry.deleteMany({
    where: { id: idSchema.parse(field(formData, 'id')), activityId: null },
  });
  revalidatePath('/gestion', 'layout');
}
