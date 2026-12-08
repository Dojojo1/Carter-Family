'use server';

import { revalidatePath } from 'next/cache';
import type { FormState } from '@/app/gestion/actions';
import { field, idSchema, text } from '@/server/form-data';
import { MAX_IMAGE_BYTES, sniffImage } from '@/server/images';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

/** Photo de profil : le membre lui-même, ou un compte qui modifie les membres. */
export async function uploadAvatar(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount();
  const memberId = idSchema.parse(field(formData, 'memberId'));
  if (account.memberId !== memberId && !can(account, 'members.edit'))
    return { error: 'Tu ne peux changer que ta propre photo.' };
  const file = formData.get('photo');
  if (!(file instanceof File) || file.size === 0) return { error: 'Choisis une image.' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'Image trop lourde (2 Mo au plus).' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return { error: 'Format non pris en charge (PNG, JPEG ou WebP).' };
  const prisma = requireDatabase();
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { avatarId: true },
  });
  if (!member) return { error: 'Membre introuvable.' };
  await prisma.$transaction(async (tx) => {
    const image = await tx.image.create({ data: { mime, data: bytes } });
    await tx.member.update({ where: { id: memberId }, data: { avatarId: image.id } });
    if (member.avatarId) await tx.image.delete({ where: { id: member.avatarId } });
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

export async function addWarning(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('warnings.manage');
  const memberId = idSchema.parse(field(formData, 'memberId'));
  const reason = text(500).min(1, 'Motif obligatoire.').safeParse(field(formData, 'reason'));
  if (!reason.success) return { error: 'Motif obligatoire.' };
  await requireDatabase().warning.create({
    data: { memberId, reason: reason.data, createdById: account.id },
  });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Les avertissements s'enlèvent à la main, y compris les automatiques. */
export async function removeWarning(formData: FormData) {
  await requireAccount('warnings.manage');
  await requireDatabase().warning.delete({ where: { id: idSchema.parse(field(formData, 'id')) } });
  revalidatePath('/gestion', 'layout');
}

/** Relie un compte de connexion à son personnage (ouvre son espace perso). */
export async function linkAccountMember(formData: FormData) {
  await requireAccount('accounts.manage');
  const accountId = idSchema.parse(field(formData, 'id'));
  const memberId = field(formData, 'memberId') || null;
  const prisma = requireDatabase();
  await prisma.$transaction(async (tx) => {
    // Un personnage n'a qu'un compte : on le détache d'un éventuel autre compte.
    if (memberId) await tx.account.updateMany({ where: { memberId }, data: { memberId: null } });
    await tx.account.update({ where: { id: accountId }, data: { memberId } });
  });
  revalidatePath('/gestion', 'layout');
}
