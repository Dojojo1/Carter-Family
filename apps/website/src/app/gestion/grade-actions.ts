'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import { chooseGradeRoles } from '@/server/discord-roles';
import { field, fields, firstIssue, idSchema, text } from '@/server/form-data';
import { isPermission } from '@/server/permissions';
import { QUOTAS } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';

const gradeName = text(40).min(1, 'Nom du grade obligatoire.');
const quota = z.coerce.number().int().min(0).max(1_000_000).catch(0);

export async function savePermissions(formData: FormData) {
  await requireAccount('permissions.manage');
  const prisma = requireDatabase();
  const grades = await prisma.grade.findMany({ select: { id: true } });
  await prisma.$transaction(
    grades.map((grade) =>
      prisma.grade.update({
        where: { id: grade.id },
        data: { permissions: fields(formData, `perm:${grade.id}`).filter(isPermission) },
      }),
    ),
  );
  revalidatePath('/gestion', 'layout');
}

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

/** Les rôles Discord cochés deviennent des grades ; les décochés cessent de l'être. */
export async function saveGradeRoles(formData: FormData) {
  await requireAccount('permissions.manage');
  const roleIds = fields(formData, 'role').filter(
    (v) => discordSnowflakeSchema.safeParse(v).success,
  );
  await chooseGradeRoles(requireDatabase(), roleIds);
  revalidatePath('/gestion', 'layout');
}

export async function createGrade(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('permissions.manage');
  const name = gradeName.safeParse(field(formData, 'name'));
  if (!name.success) return { error: firstIssue(name.error) };
  const prisma = requireDatabase();
  const last = await prisma.grade.aggregate({ _max: { rank: true } });
  try {
    await prisma.grade.create({
      data: { name: name.data, rank: (last._max.rank ?? -1) + 1, permissions: [] },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Ce grade existe déjà.' };
    throw error;
  }
  revalidatePath('/gestion/conseil');
  return { ok: true };
}

export async function renameGrade(formData: FormData) {
  await requireAccount('permissions.manage');
  const name = gradeName.safeParse(field(formData, 'name'));
  if (!name.success) return;
  // Un grade lié à Discord garde le nom de son rôle.
  await requireDatabase()
    .grade.updateMany({
      where: { id: idSchema.parse(field(formData, 'id')), discordRoleId: null },
      data: { name: name.data },
    })
    .catch(() => undefined);
  revalidatePath('/gestion', 'layout');
}

export async function moveGrade(formData: FormData) {
  await requireAccount('permissions.manage');
  const prisma = requireDatabase();
  // Seuls les grades créés à la main se déplacent ; les autres suivent l'ordre des rôles Discord.
  const grades = await prisma.grade.findMany({
    where: { discordRoleId: null },
    orderBy: { rank: 'asc' },
  });
  const index = grades.findIndex((g) => g.id === field(formData, 'id'));
  const swap = index + (field(formData, 'direction') === 'up' ? -1 : 1);
  const a = grades[index];
  const b = grades[swap];
  if (!a || !b) return;
  await prisma.$transaction([
    prisma.grade.update({ where: { id: a.id }, data: { rank: b.rank } }),
    prisma.grade.update({ where: { id: b.id }, data: { rank: a.rank } }),
  ]);
  revalidatePath('/gestion', 'layout');
}

export async function deleteGrade(formData: FormData) {
  await requireAccount('permissions.manage');
  await requireDatabase().grade.delete({ where: { id: idSchema.parse(field(formData, 'id')) } });
  revalidatePath('/gestion', 'layout');
}
