import type { Database, Transaction } from '@carter-family/database';
import type { DiscordGuildMember } from './discord-login';
import { gradeAfterLogin, nameCandidates } from './discord-login';
import { gradeForRoles, linkedGrades } from './discord-members';
import { recordMemberChange } from './member-history';
import { generatePassword, hashPassword } from './password';
import { loginName } from './username';

/** Premier nom RP libre (le nom de connexion en découle et doit être unique). */
async function freeName(tx: Transaction, name: string) {
  for (const candidate of nameCandidates(name)) {
    const taken = await tx.account.findUnique({
      where: { username: loginName(candidate) },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  throw new Error('No free member name');
}

/** Compte pour la connexion Discord : mot de passe inconnu, rien à changer à l'entrée. */
async function createDiscordLogin(
  tx: Transaction,
  member: { id: string; rpName: string },
  passwordHash: string,
) {
  const account = await tx.account.create({
    data: {
      username: loginName(member.rpName),
      memberId: member.id,
      passwordHash,
      mustChangePassword: false,
    },
    select: { id: true },
  });
  return account.id;
}

/**
 * Connexion d'un joueur Discord (ADR 0018) : refus sans le rôle d'accès ; sinon son membre (créé au
 * besoin, avec son compte) prend le grade de son rôle le plus haut. Renvoie le compte à ouvrir.
 */
export async function signInWithDiscord(
  prisma: Database,
  player: DiscordGuildMember,
  accessRoleId: string,
): Promise<{ accountId: string } | { refused: 'role' }> {
  if (!player.roles.includes(accessRoleId)) return { refused: 'role' };

  const top = gradeForRoles(await linkedGrades(prisma), player.roles);
  // Haché hors transaction : scrypt est lent. Inutilisé si le compte existe déjà.
  const unknownPasswordHash = await hashPassword(generatePassword());

  const accountId = await prisma.$transaction(async (tx) => {
    const existing = await tx.member.findUnique({
      where: { discordUserId: player.userId },
      select: {
        id: true,
        rpName: true,
        gradeId: true,
        status: true,
        grade: { select: { id: true, discordRoleId: true } },
        account: { select: { id: true } },
      },
    });
    if (!existing) {
      const member = await tx.member.create({
        data: {
          rpName: await freeName(tx, player.displayName),
          discordUserId: player.userId,
          gradeId: top?.id ?? null,
          joinedAt: new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`),
        },
        select: { id: true, rpName: true },
      });
      return createDiscordLogin(tx, member, unknownPasswordHash);
    }
    const current = existing.grade && {
      id: existing.grade.id,
      fromDiscord: existing.grade.discordRoleId !== null,
    };
    const gradeId = gradeAfterLogin(top, current);
    await tx.member.update({ where: { id: existing.id }, data: { gradeId } });
    await recordMemberChange(tx, existing.id, existing, { gradeId, status: existing.status });
    if (!existing.account) return createDiscordLogin(tx, existing, unknownPasswordHash);
    // Il a le rôle : un accès retiré plus tôt lui est rendu (ADR 0019).
    await tx.account.update({
      where: { id: existing.account.id },
      data: { accessRevokedAt: null },
    });
    return existing.account.id;
  });
  return { accountId };
}
