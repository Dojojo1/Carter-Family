import type { DiscordMember } from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { gradeAfterLogin, topGrade } from './discord-login';
import { recordMemberChange } from './member-history';

/** Grades reliés à un rôle Discord, avec la position du rôle. */
export async function linkedGrades(prisma: Database) {
  const grades = await prisma.grade.findMany({
    where: { discordRoleId: { not: null } },
    select: { id: true, discordRoleId: true, discordRole: { select: { position: true } } },
  });
  return grades.flatMap((grade) =>
    grade.discordRoleId
      ? [
          {
            id: grade.id,
            roleId: grade.discordRoleId,
            rolePosition: grade.discordRole?.position ?? -1,
          },
        ]
      : [],
  );
}

/** Grade du rôle le plus haut parmi `roles`, ou `null`. */
export function gradeForRoles(
  grades: readonly { id: string; roleId: string; rolePosition: number }[],
  roles: readonly string[],
) {
  const owned = new Set(roles);
  return topGrade(grades.filter((grade) => owned.has(grade.roleId)));
}

/** Rôle d'accès lu dans la configuration du site ; sans lui, aucun accès n'est retiré. */
export function accessRoleId(environment: Readonly<Record<string, string | undefined>>) {
  const value = environment.DISCORD_ACCESS_ROLE_ID ?? '';
  return /^\d{17,20}$/.test(value) ? value : null;
}

/**
 * Liste complète des membres du serveur, envoyée par le bot à chaque changement (ADR 0019). Pour
 * chaque membre du site relié à Discord : grade du rôle le plus haut ; sans le rôle d'accès (ou
 * absent du serveur), accès retiré à son compte, sauf propriétaire ; rendu s'il retrouve le rôle.
 */
export async function syncDiscordMembers(
  prisma: Database,
  members: readonly DiscordMember[],
  accessRole: string | null,
) {
  const rolesById = new Map(members.map((member) => [member.userId, member.roles]));
  const [grades, linked] = await Promise.all([
    linkedGrades(prisma),
    prisma.member.findMany({
      where: { discordUserId: { not: null } },
      select: {
        id: true,
        discordUserId: true,
        gradeId: true,
        status: true,
        grade: { select: { discordRoleId: true } },
        account: { select: { id: true, isOwner: true, accessRevokedAt: true } },
      },
    }),
  ]);
  const now = new Date();
  let revoked = 0;
  await prisma.$transaction(async (tx) => {
    for (const member of linked) {
      // Absent de la liste : il a quitté le serveur, donc plus aucun rôle.
      const roles = rolesById.get(member.discordUserId ?? '') ?? [];
      const current = member.gradeId
        ? { id: member.gradeId, fromDiscord: member.grade?.discordRoleId != null }
        : null;
      const gradeId = gradeAfterLogin(gradeForRoles(grades, roles), current);
      if (gradeId !== member.gradeId) {
        await tx.member.update({ where: { id: member.id }, data: { gradeId } });
        await recordMemberChange(tx, member.id, member, { gradeId, status: member.status });
      }

      const account = member.account;
      if (!account || account.isOwner || !accessRole) continue;
      const allowed = roles.includes(accessRole);
      if (!allowed && !account.accessRevokedAt) {
        await tx.account.update({ where: { id: account.id }, data: { accessRevokedAt: now } });
        revoked += 1;
      } else if (allowed && account.accessRevokedAt) {
        await tx.account.update({ where: { id: account.id }, data: { accessRevokedAt: null } });
      }
    }
  });
  return { linked: linked.length, revoked };
}
