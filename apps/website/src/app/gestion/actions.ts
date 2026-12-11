'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isUniqueViolation, MemberStatus } from '@/server/database-helpers';
import { chooseGradeRoles } from '@/server/discord-roles';
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from '@/server/login-throttle';
import { generatePassword, hashPassword, verifyPassword } from '@/server/password';
import { createMemberLogin, renameMemberLogin, type Transaction } from '@/server/member-account';
import { isPermission } from '@/server/permissions';
import {
  closeSession,
  isAccessRevoked,
  openSession,
  requireAccount,
  requireDatabase,
} from '@/server/session';
import { usernameSchema } from '@/server/username';

export type FormState =
  { error?: string; password?: string; ok?: boolean; username?: string; id?: string } | undefined;

const newPassword = z.string().min(10, 'Mot de passe : 10 caractères minimum.').max(200);
const id = z.string().min(1).max(64);
const text = (max: number) => z.string().trim().max(max);

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

// Empreinte factice : même durée de vérification que l'identifiant existe ou non.
const DUMMY_HASH = hashPassword('carter-family-dummy-password');

// ───────── Connexion ─────────

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const name = usernameSchema.safeParse(field(formData, 'username'));
  const password = field(formData, 'password');
  // L'identifiant saisi est renvoyé pour ne pas vider le champ après un refus.
  const refusal = {
    error: 'Nom ou mot de passe incorrect.',
    username: field(formData, 'username').slice(0, 80),
  };
  if (!name.success || !password) return refusal;
  if (isLoginBlocked(name.data))
    return { ...refusal, error: 'Trop d’essais. Réessaie dans 15 minutes.' };

  const account = await requireDatabase().account.findUnique({ where: { username: name.data } });
  const valid = await verifyPassword(password, account?.passwordHash ?? (await DUMMY_HASH));
  if (!account || !valid) {
    recordLoginFailure(name.data);
    return refusal;
  }
  clearLoginFailures(name.data);
  if (isAccessRevoked(account))
    return {
      ...refusal,
      error: 'Accès retiré : ton rôle Discord ne donne plus accès à la gestion.',
    };
  await openSession(account.id);
  redirect(account.mustChangePassword ? '/gestion/mot-de-passe' : '/gestion');
}

export async function logout() {
  await closeSession();
  redirect('/gestion/connexion');
}

export async function changePassword(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount(undefined, { allowPasswordChange: true });
  const parsed = newPassword.safeParse(field(formData, 'password'));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Formulaire invalide.' };
  if (parsed.data !== field(formData, 'confirm'))
    return { error: 'Les deux mots de passe ne correspondent pas.' };
  await requireDatabase().account.update({
    where: { id: account.id },
    data: { passwordHash: await hashPassword(parsed.data), mustChangePassword: false },
  });
  redirect('/gestion');
}

// ───────── Membres ─────────

const memberSchema = z.object({
  rpName: text(80).min(1, 'Nom et prénom obligatoires.'),
  gradeId: z
    .string()
    .max(64)
    .transform((v) => v || null),
  status: z.enum(MemberStatus),
  joinedAt: z.iso.date('Date d’arrivée invalide.'),
  note: text(1000),
  phone: text(20).regex(/^[0-9 +-]*$/, 'Téléphone : chiffres, espaces et tirets seulement.'),
  gameId: text(20).regex(/^[A-Za-z0-9-]*$/, 'Numéro d’identité : lettres et chiffres seulement.'),
});

function readMember(formData: FormData) {
  const parsed = memberSchema.safeParse({
    rpName: field(formData, 'rpName'),
    gradeId: field(formData, 'gradeId'),
    status: field(formData, 'status'),
    joinedAt: field(formData, 'joinedAt'),
    note: field(formData, 'note'),
    phone: field(formData, 'phone'),
    gameId: field(formData, 'gameId'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Formulaire invalide.' };
  const { joinedAt, ...rest } = parsed.data;
  return { data: { ...rest, joinedAt: new Date(`${joinedAt}T00:00:00Z`) } };
}

const NAME_TAKEN = 'Un autre membre porte déjà ce nom (ou un nom qui s’écrit pareil).';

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
    revalidatePath('/gestion', 'layout');
    return { password };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: NAME_TAKEN };
    throw error;
  }
}

/** Le nom de connexion suit le nom RP. */
export async function updateMember(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('members.edit');
  const memberId = id.parse(field(formData, 'id'));
  const member = readMember(formData);
  if (!member.data) return { error: member.error };
  try {
    await requireDatabase().$transaction(async (tx) => {
      const updated = await tx.member.update({
        where: { id: memberId },
        data: member.data,
        select: { id: true, rpName: true },
      });
      await renameMemberLogin(tx, updated);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: NAME_TAKEN };
    throw error;
  }
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Un propriétaire reste toujours : on ne retire jamais le dernier. */
async function otherOwners(tx: Transaction, accountId: string) {
  return tx.account.count({ where: { isOwner: true, id: { not: accountId } } });
}

/**
 * Le membre et son compte partent ensemble. Jamais son propre compte ; un propriétaire seulement
 * par un propriétaire, et jamais le dernier.
 */
export async function deleteMember(formData: FormData) {
  const viewer = await requireAccount('members.edit');
  const memberId = id.parse(field(formData, 'id'));
  await requireDatabase().$transaction(async (tx) => {
    const account = await tx.account.findUnique({
      where: { memberId },
      select: { id: true, isOwner: true },
    });
    if (account?.id === viewer.id) return;
    if (account?.isOwner && (!viewer.isOwner || (await otherOwners(tx, account.id)) === 0)) return;
    if (account) await tx.account.delete({ where: { id: account.id } });
    await tx.member.delete({ where: { id: memberId } });
  });
  revalidatePath('/gestion', 'layout');
}

// ───────── Comptes ─────────

/** Compte d'un membre ajouté avant que chaque membre ait le sien. */
export async function createMemberAccount(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAccount('accounts.manage');
  const memberId = id.parse(field(formData, 'memberId'));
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
    where: { id: id.parse(field(formData, 'id')) },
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
  const memberId = id.parse(field(formData, 'memberId'));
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
  const accountId = id.parse(field(formData, 'id'));
  const isOwner = field(formData, 'owner') === 'on';
  if (accountId === viewer.id) return;
  await requireDatabase().account.update({ where: { id: accountId }, data: { isOwner } });
  revalidatePath('/gestion', 'layout');
}

/**
 * Supprime un ancien compte sans personnage. Jamais soi-même ; un propriétaire seulement par un
 * propriétaire, et jamais le dernier.
 */
export async function deleteAccount(formData: FormData) {
  const viewer = await requireAccount('accounts.manage');
  const accountId = id.parse(field(formData, 'id'));
  if (accountId === viewer.id) return;
  await requireDatabase().$transaction(async (tx) => {
    const target = await tx.account.findUnique({
      where: { id: accountId },
      select: { isOwner: true },
    });
    if (!target) return;
    if (target.isOwner && (!viewer.isOwner || (await otherOwners(tx, accountId)) === 0)) return;
    await tx.account.delete({ where: { id: accountId } });
  });
  revalidatePath('/gestion', 'layout');
}

// ───────── Grades et autorisations ─────────

export async function savePermissions(formData: FormData) {
  await requireAccount('permissions.manage');
  const prisma = requireDatabase();
  const grades = await prisma.grade.findMany({ select: { id: true } });
  await prisma.$transaction(
    grades.map((grade) =>
      prisma.grade.update({
        where: { id: grade.id },
        data: {
          permissions: formData
            .getAll(`perm:${grade.id}`)
            .filter((v): v is string => typeof v === 'string' && isPermission(v)),
        },
      }),
    ),
  );
  revalidatePath('/gestion', 'layout');
}

/** Les rôles Discord cochés deviennent des grades ; les décochés cessent de l'être. */
export async function saveGradeRoles(formData: FormData) {
  await requireAccount('permissions.manage');
  const roleIds = formData
    .getAll('role')
    .filter((v): v is string => discordSnowflakeSchema.safeParse(v).success);
  await chooseGradeRoles(requireDatabase(), roleIds);
  revalidatePath('/gestion', 'layout');
}

const gradeName = text(40).min(1, 'Nom du grade obligatoire.');

export async function createGrade(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('permissions.manage');
  const name = gradeName.safeParse(field(formData, 'name'));
  if (!name.success) return { error: name.error.issues[0]?.message ?? 'Formulaire invalide.' };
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
      where: { id: id.parse(field(formData, 'id')), discordRoleId: null },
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
  await requireDatabase().grade.delete({ where: { id: id.parse(field(formData, 'id')) } });
  revalidatePath('/gestion', 'layout');
}
