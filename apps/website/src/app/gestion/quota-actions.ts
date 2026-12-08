'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { field } from '@/server/form-data';
import { QUOTAS } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';

const quota = z.coerce.number().int().min(0).max(1_000_000).catch(0);

/** Quotas de la semaine par grade (0 = pas de quota). */
export async function saveQuotas(formData: FormData) {
  await requireAccount('permissions.manage');
  const prisma = requireDatabase();
  const grades = await prisma.grade.findMany({ select: { id: true } });
  await prisma.$transaction(
    grades.map((g) =>
      prisma.grade.update({
        where: { id: g.id },
        data: Object.fromEntries(
          QUOTAS.map((q) => [q.field, quota.parse(field(formData, `${q.field}:${g.id}`) || '0')]),
        ),
      }),
    ),
  );
  revalidatePath('/gestion', 'layout');
}
