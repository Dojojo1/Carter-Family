'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { amountSchema, field, firstIssue, idSchema, text } from '@/server/form-data';
import { readImageUpload } from '@/server/images';
import { requireAccount, requireDatabase } from '@/server/session';

/** Contrats passés par la famille avec des garages (ADR 0013). */
const contractSchema = z.object({
  garage: text(80).min(1, 'Nom du garage obligatoire.'),
  memberId: idSchema.optional(),
  amount: amountSchema,
  startsOn: z.iso.date('Date de début invalide.'),
  endsOn: z.iso.date('Date de fin invalide.').optional(),
  status: z.enum(['ACTIVE', 'DONE', 'CANCELLED']),
  notes: text(1000),
});

const day = (value: string) => new Date(`${value}T00:00:00Z`);

export async function saveContract(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const parsed = contractSchema.safeParse({
    garage: field(formData, 'garage'),
    memberId: field(formData, 'memberId') || undefined,
    amount: field(formData, 'amount') || '0',
    startsOn: field(formData, 'startsOn'),
    endsOn: field(formData, 'endsOn') || undefined,
    status: field(formData, 'status') || 'ACTIVE',
    notes: field(formData, 'notes'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { startsOn, endsOn, memberId, ...rest } = parsed.data;
  if (endsOn && endsOn < startsOn) return { error: 'La fin doit venir après le début.' };
  const photo = await readImageUpload(formData, 'photo');
  if (photo && 'error' in photo) return photo;

  const prisma = requireDatabase();
  if (memberId && !(await prisma.member.findUnique({ where: { id: memberId } })))
    return { error: 'Membre introuvable.' };
  const data = {
    ...rest,
    memberId: memberId ?? null,
    startsOn: day(startsOn),
    endsOn: endsOn ? day(endsOn) : null,
  };
  const id = field(formData, 'id');
  await prisma.$transaction(async (tx) => {
    const saved = id
      ? await tx.contract.update({ where: { id: idSchema.parse(id) }, data })
      : await tx.contract.create({ data });
    if (!photo) return;
    const image = await tx.image.create({ data: { mime: photo.mime, data: photo.bytes } });
    await tx.contract.update({ where: { id: saved.id }, data: { imageId: image.id } });
    if (saved.imageId) await tx.image.delete({ where: { id: saved.imageId } });
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

export async function deleteContract(formData: FormData) {
  await requireAccount('contracts.manage');
  await requireDatabase().$transaction(async (tx) => {
    const removed = await tx.contract.delete({
      where: { id: idSchema.parse(field(formData, 'id')) },
    });
    if (removed.imageId) await tx.image.delete({ where: { id: removed.imageId } });
  });
  revalidatePath('/gestion', 'layout');
}
