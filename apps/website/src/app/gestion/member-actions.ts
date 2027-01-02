'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation, MemberStatus } from '@/server/database-helpers';
import { field, firstIssue, idSchema, phoneSchema, text } from '@/server/form-data';
import { readImageUpload } from '@/server/images';
import { createMemberLogin, NAME_TAKEN, renameMemberLogin } from '@/server/member-account';
import { recordMemberChange } from '@/server/member-history';
import { isProtectedOwner } from '@/server/owner';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

const memberSchema = z.object({
  rpName: text(80).min(1, 'Nom et prénom obligatoires.'),
  gradeId: z
    .string()
    .max(64)
    .transform((v) => v || null),
  status: z.enum(MemberStatus),
  joinedAt: z.iso.date('Date d’arrivée invalide.'),
  note: text(1000),
  phone: phoneSchema,
  gameId: text(20).regex(/^[A-Za-z0-9-]*$/, 'Numéro d’identité : lettres et chiffres seulement.'),
});

function readMember(formData: FormData) {
  const parsed = memberSchema.safeParse(
    Object.fromEntries(Object.keys(memberSchema.shape).map((key) => [key, field(formData, key)])),
  );
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { joinedAt, ...rest } = parsed.data;
  return { data: { ...rest, joinedAt: new Date(`${joinedAt}T00:00:00Z`) } };
}

/** Un membre et son compte en même temps : il se connecte avec son nom RP (ADR 0017). */
export async function createMember(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('members.edit');
  const member = readMember(formData);
  if (!member.data) return { error: member.error };
  try {
    const password = await requireDatabase().$transaction(async (tx) => {
      const created = await tx.member.create({
        data: member.data,
        select: { id: true, rpName: true },
      });
      return createMemberLogin(tx, created);
    });
    changed('/gestion', 'layout');
    return { password };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: NAME_TAKEN };
    throw error;
  }
}

/** Le nom de connexion suit le nom RP. */
export async function updateMember(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('members.edit');
  const memberId = idSchema.parse(field(formData, 'id'));
  const member = readMember(formData);
  if (!member.data) return { error: member.error };
  try {
    await requireDatabase().$transaction(async (tx) => {
      const before = await tx.member.findUniqueOrThrow({
        where: { id: memberId },
        select: { gradeId: true, status: true },
      });
      const updated = await tx.member.update({
        where: { id: memberId },
        data: member.data,
        select: { id: true, rpName: true },
      });
      await recordMemberChange(tx, memberId, before, member.data);
      await renameMemberLogin(tx, updated);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: NAME_TAKEN };
    throw error;
  }
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Le membre et son compte partent ensemble. Jamais son propre compte, ni un propriétaire protégé. */
export async function deleteMember(formData: FormData) {
  const viewer = await requireAccount('members.edit');
  const memberId = idSchema.parse(field(formData, 'id'));
  await requireDatabase().$transaction(async (tx) => {
    const account = await tx.account.findUnique({
      where: { memberId },
      select: { id: true, isOwner: true },
    });
    if (account?.id === viewer.id) return;
    if (account && (await isProtectedOwner(tx, viewer, account))) return;
    if (account) await tx.account.delete({ where: { id: account.id } });
    await tx.member.delete({ where: { id: memberId } });
  });
  changed('/gestion', 'layout');
}

/** Photo de profil : le membre lui-même, ou un compte qui modifie les membres. */
export async function uploadAvatar(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount();
  const memberId = idSchema.parse(field(formData, 'memberId'));
  if (account.memberId !== memberId && !can(account, 'members.edit'))
    return { error: 'Tu ne peux changer que ta propre photo.' };
  const upload = await readImageUpload(formData, 'photo');
  if (!upload) return { error: 'Choisis une image.' };
  if ('error' in upload) return upload;
  const { mime, bytes } = upload;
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
  changed('/gestion', 'layout');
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
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Les avertissements s'enlèvent à la main, y compris les automatiques. */
export async function removeWarning(formData: FormData) {
  await requireAccount('warnings.manage');
  await requireDatabase().warning.delete({ where: { id: idSchema.parse(field(formData, 'id')) } });
  changed('/gestion', 'layout');
}
