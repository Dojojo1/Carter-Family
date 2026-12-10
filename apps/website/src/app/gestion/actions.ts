'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isUniqueViolation, MemberStatus } from '@/server/database-helpers';
import { chooseGradeRoles } from '@/server/discord-roles';
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from '@/server/login-throttle';
import { generatePassword, hashPassword, verifyPassword } from '@/server/password';
import { createMemberLogin } from '@/server/member-account';
import { can, isPermission } from '@/server/permissions';
import { closeSession, openSession, requireAccount, requireDatabase } from '@/server/session';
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
    error: 'Identifiant ou mot de passe incorrect.',
    username: field(formData, 'username').slice(0, 32),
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
  rpName: text(80).min(1, 'Nom RP obligatoire.'),
  gradeId: z
    .string()
    .max(64)
    .transform((v) => v || null),
  status: z.enum(MemberStatus),
  joinedAt: z.iso.date('Date d’arrivée invalide.'),
  note: text(1000),
  phone: text(20).regex(/^[0-9 +-]*$/, 'Téléphone : chiffres, espaces et tirets seulement.'),
  gameId: text(20).regex(/^[A-Za-z0-9-]*$/, 'Identifiant en jeu : lettres et chiffres seulement.'),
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

/** Identifiant facultatif du formulaire : vide, pas de compte ; sinon il doit être valide. */
function readUsername(formData: FormData) {
  const raw = field(formData, 'username');
  if (!raw.trim()) return { username: null };
  const parsed = usernameSchema.safeParse(raw);
  return parsed.success
    ? { username: parsed.data }
    : { error: parsed.error.issues[0]?.message ?? 'Identifiant invalide.' };
}

/** Un membre, et son compte en même temps si un identifiant est donné (droit « comptes »). */
export async function createMember(_state: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireAccount('members.edit');
  const member = readMember(formData);
  if (!member.data) return { error: member.error };
  const login = can(viewer, 'accounts.manage') ? readUsername(formData) : { username: null };
  if ('error' in login) return { error: login.error };
  try {
    const password = await requireDatabase().$transaction(async (tx) => {
      const created = await tx.member.create({ data: member.data, select: { id: true } });
      return login.username ? createMemberLogin(tx, login.username, created.id) : undefined;
    });
    revalidatePath('/gestion', 'layout');
    return password ? { password } : { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Cet identifiant existe déjà.' };
    throw error;
  }
}

export async function updateMember(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('members.edit');
  const memberId = id.parse(field(formData, 'id'));
  const member = readMember(formData);
  if (!member.data) return { error: member.error };
  await requireDatabase().member.update({ where: { id: memberId }, data: member.data });
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}

/** Le membre et son compte partent ensemble ; le compte du propriétaire reste (détaché). */
export async function deleteMember(formData: FormData) {
  const viewer = await requireAccount('members.edit');
  const memberId = id.parse(field(formData, 'id'));
  await requireDatabase().$transaction(async (tx) => {
    if (can(viewer, 'accounts.manage'))
      await tx.account.deleteMany({ where: { memberId, isOwner: false, id: { not: viewer.id } } });
    await tx.member.delete({ where: { id: memberId } });
  });
  revalidatePath('/gestion', 'layout');
}

// ───────── Comptes ─────────

/** Compte d'un membre qui n'en a pas encore. */
export async function createMemberAccount(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAccount('accounts.manage');
  const memberId = id.parse(field(formData, 'memberId'));
  const login = readUsername(formData);
  if ('error' in login) return { error: login.error };
  if (!login.username) return { error: 'Choisis un identifiant.' };
  const { username } = login;
  try {
    const password = await requireDatabase().$transaction(async (tx) => {
      const member = await tx.member.findUnique({
        where: { id: memberId },
        select: { account: { select: { id: true } } },
      });
      if (!member || member.account) return null;
      return createMemberLogin(tx, username, memberId);
    });
    if (!password) return { error: 'Ce membre a déjà un compte, ou n’existe plus.' };
    // Pas de rafraîchissement : la ligne passerait en « compte créé » et le mot de passe
    // provisoire, affiché une seule fois, disparaîtrait. La liste se met à jour à la visite suivante.
    return { password };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Cet identifiant existe déjà.' };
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
    return { error: 'Seul le propriétaire peut changer son mot de passe.' };
  const password = generatePassword();
  await requireDatabase().account.update({
    where: { id: target.id },
    data: { passwordHash: await hashPassword(password), mustChangePassword: true },
  });
  return { password };
}

/** Relie un compte sans personnage à un membre qui n'a pas de compte. */
export async function linkAccount(formData: FormData) {
  await requireAccount('accounts.manage');
  const accountId = id.parse(field(formData, 'id'));
  const memberId = field(formData, 'memberId') || null;
  const prisma = requireDatabase();
  await prisma.$transaction(async (tx) => {
    // Un personnage n'a qu'un compte : on le détache d'un éventuel autre compte.
    if (memberId)
      await tx.account.updateMany({
        where: { memberId, id: { not: accountId } },
        data: { memberId: null },
      });
    await tx.account.update({ where: { id: accountId }, data: { memberId } });
  });
  revalidatePath('/gestion', 'layout');
}

export async function deleteAccount(formData: FormData) {
  const viewer = await requireAccount('accounts.manage');
  const accountId = id.parse(field(formData, 'id'));
  // Jamais soi-même ni le propriétaire : personne ne peut se retrouver bloqué dehors.
  if (accountId === viewer.id) return;
  await requireDatabase().account.deleteMany({ where: { id: accountId, isOwner: false } });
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
