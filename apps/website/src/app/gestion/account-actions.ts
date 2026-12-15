'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import { field, idSchema } from '@/server/form-data';
import { createMemberLogin, NAME_TAKEN } from '@/server/member-account';
import { isProtectedOwner } from '@/server/owner';
import { generatePassword, hashPassword } from '@/server/password';
import { requireAccount, requireDatabase } from '@/server/session';

/** Compte d'un membre ajouté avant que chaque membre ait le sien. */
export async function createMemberAccount(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAccount('accounts.manage');
  const memberId = idSchema.parse(field(formData, 'memberId'));
  try {
    const password = await requireDatabase().$transaction(async (tx) => {
      const member = await tx.member.findUnique({
        where: { id: memberId },
        select: { id: true, rpName: true, account: { select: { id: true } } },
      });
      if (!member || member.account) return null;
      return createMemberLogin(tx, member);
    });
    if (!password) return { error: 'Ce membre a déjà un compte, ou n’existe plus.' };
    // Pas de rafraîchissement : la ligne passerait en « compte créé » et le mot de passe
    // provisoire, affiché une seule fois, disparaîtrait. La liste se met à jour à la visite suivante.
    return { password };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: NAME_TAKEN };
    throw error;
  }
}

export async function resetAccountPassword(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await requireAccount('accounts.manage');
  const target = await requireDatabase().account.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  if (!target) return { error: 'Compte introuvable.' };
  if (target.isOwner && !viewer.isOwner)
    return { error: 'Seul un propriétaire peut changer son mot de passe.' };
  const password = generatePassword();
  await requireDatabase().account.update({
    where: { id: target.id },
    data: { passwordHash: await hashPassword(password), mustChangePassword: true },
  });
  return { password };
}

/**
 * Compte Discord du membre : il décidera qui entre sur ce compte par Discord (ADR 0017). Droit
 * « comptes » ; sur un compte propriétaire, seulement par un propriétaire. Vide : retiré.
 */
export async function setDiscordUser(_state: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireAccount('accounts.manage');
  const memberId = idSchema.parse(field(formData, 'memberId'));
  const raw = field(formData, 'discordUserId').trim();
  const parsed = discordSnowflakeSchema.safeParse(raw);
  if (raw && !parsed.success) return { error: 'ID Discord : 17 à 20 chiffres.' };
  const prisma = requireDatabase();
  const owner = await prisma.account.findFirst({
    where: { memberId, isOwner: true },
    select: { id: true },
  });
  if (owner && !viewer.isOwner)
    return { error: 'Seul un propriétaire peut changer le Discord d’un propriétaire.' };
  try {
    await prisma.member.update({
      where: { id: memberId },
      data: { discordUserId: parsed.success ? parsed.data : null },
    });
  } catch (error) {
    if (isUniqueViolation(error))
      return { error: 'Ce compte Discord est déjà relié à un autre membre.' };
    throw error;
  }
  revalidatePath('/gestion/membres');
  return { ok: true };
}

/** Donne ou retire « propriétaire » (tous les droits). Réservé aux propriétaires ; pas à soi-même. */
export async function setOwner(formData: FormData) {
  const viewer = await requireAccount();
  if (!viewer.isOwner) return;
  const accountId = idSchema.parse(field(formData, 'id'));
  const isOwner = field(formData, 'owner') === 'on';
  if (accountId === viewer.id) return;
  await requireDatabase().account.update({ where: { id: accountId }, data: { isOwner } });
  revalidatePath('/gestion', 'layout');
}

/** Supprime un ancien compte sans personnage. Jamais soi-même, ni un propriétaire protégé. */
export async function deleteAccount(formData: FormData) {
  const viewer = await requireAccount('accounts.manage');
  const accountId = idSchema.parse(field(formData, 'id'));
  if (accountId === viewer.id) return;
  await requireDatabase().$transaction(async (tx) => {
    const target = await tx.account.findUnique({
      where: { id: accountId },
      select: { id: true, isOwner: true },
    });
    if (!target || (await isProtectedOwner(tx, viewer, target))) return;
    await tx.account.delete({ where: { id: accountId } });
  });
  revalidatePath('/gestion', 'layout');
}
