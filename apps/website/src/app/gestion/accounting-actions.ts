'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import { MoneyKind } from '@/server/database-helpers';
import type { FormState } from '@/app/gestion/form-state';
import { amountSchema, field, firstIssue, idSchema, text } from '@/server/form-data';
import { cleanFromRate } from '@/utils/laundering';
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
  changed('/gestion', 'layout');
  return { ok: true };
}

/**
 * Blanchiment : argent sale donné et taux rendu ; le propre se calcule tout seul. Sans « Déjà
 * reçu », il reste en cours jusqu'à sa validation.
 */
export async function addLaundering(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('accounting.manage');
  const dirty = positive.safeParse(field(formData, 'amount'));
  const rate = z.coerce.number().int().min(1).max(100).safeParse(field(formData, 'rate'));
  if (!dirty.success) return { error: 'Argent sale donné : montant obligatoire.' };
  if (!rate.success) return { error: 'Taux : un nombre entre 1 et 100.' };
  const at = readDate(formData);
  if (!at) return { error: 'Date invalide.' };
  const label = text(120).parse(field(formData, 'label')) || 'Blanchiment';
  await requireDatabase().ledgerEntry.create({
    data: {
      kind: 'LAUNDERING',
      label,
      amount: dirty.data,
      cleanAmount: cleanFromRate(dirty.data, rate.data),
      pending: field(formData, 'received') !== 'on',
      money: 'DIRTY',
      at,
      createdById: account.id,
    },
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

/** L'argent propre d'un blanchiment en cours est arrivé : il entre dans la compta. */
export async function validateLaundering(formData: FormData) {
  await requireAccount('accounting.manage');
  await requireDatabase().ledgerEntry.updateMany({
    where: { id: idSchema.parse(field(formData, 'id')), kind: 'LAUNDERING', pending: true },
    data: { pending: false },
  });
  changed('/gestion', 'layout');
}

/** Les écritures nées d'une activité se suppriment avec l'activité, pas ici. */
export async function deleteLedgerEntry(formData: FormData) {
  await requireAccount('accounting.manage');
  await requireDatabase().ledgerEntry.deleteMany({
    where: { id: idSchema.parse(field(formData, 'id')), activityId: null },
  });
  changed('/gestion', 'layout');
}
