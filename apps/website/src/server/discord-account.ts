import type { DatabaseConnection } from '@carter-family/database';
import type { DiscordGuildMember } from './discord-login';
import { gradeAfterLogin, nameCandidates, topGrade } from './discord-login';
import type { Transaction } from './member-account';
import { generatePassword, hashPassword } from './password';
import { loginName } from './username';

type Prisma = DatabaseConnection['prisma'];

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
  prisma: Prisma,
  player: DiscordGuildMember,
  accessRoleId: string,
): Promise<{ accountId: string } | { refused: 'role' }> {
  if (!player.roles.includes(accessRoleId)) return { refused: 'role' };

  const linked = await prisma.grade.findMany({
    where: { discordRoleId: { in: player.roles } },
    select: { id: true, discordRole: { select: { position: true } } },
  });
  const top = topGrade(
    linked.map((grade) => ({ id: grade.id, rolePosition: grade.discordRole?.position ?? -1 })),
  );
  // Haché hors transaction : scrypt est lent. Inutilisé si le compte existe déjà.
  const unknownPasswordHash = await hashPassword(generatePassword());

  const accountId = await prisma.$transaction(async (tx) => {
    const existing = await tx.member.findUnique({
      where: { discordUserId: player.userId },
      select: {
        id: true,
        rpName: true,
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
    await tx.member.update({
      where: { id: existing.id },
      data: { gradeId: gradeAfterLogin(top, current) },
    });
    return existing.account?.id ?? createDiscordLogin(tx, existing, unknownPasswordHash);
  });
  return { accountId };
}
