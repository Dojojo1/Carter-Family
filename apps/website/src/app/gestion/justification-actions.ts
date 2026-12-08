'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { field, idSchema, text } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';
import { openGaps } from '@/server/stock';

/** Valider un écart (la quantité ouverte est soldée) ou demander une explication. */
export async function reviewGap(formData: FormData) {
  const account = await requireAccount('justifications.manage');
  const memberId = idSchema.parse(field(formData, 'memberId'));
  const itemId = idSchema.parse(field(formData, 'itemId'));
  const status = z.enum(['VALIDATED', 'EXPLAIN']).parse(field(formData, 'status'));
  const note = text(300).parse(field(formData, 'note'));
  const prisma = requireDatabase();
  // La quantité soldée est recalculée ici, jamais prise du navigateur.
  const gap = (await openGaps(prisma, { memberId })).find((g) => g.itemId === itemId);
  if (!gap) return;
  await prisma.justificationReview.create({
    data: {
      memberId,
      itemId,
      status,
      quantity: status === 'VALIDATED' ? gap.open : 0,
      note,
      reviewedById: account.id,
    },
  });
  revalidatePath('/gestion', 'layout');
}
