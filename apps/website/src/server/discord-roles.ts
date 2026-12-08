import type { DiscordRole } from '@carter-family/contracts';
import type { DatabaseConnection, Prisma as PrismaTypes } from '@carter-family/database';

type Prisma = DatabaseConnection['prisma'];
type Transaction = PrismaTypes.TransactionClient;

export type RankedGrade = { id: string; rank: number; rolePosition: number | null };

/**
 * Ordre des grades : ceux liés à Discord d'abord, du rôle le plus haut au plus bas,
 * puis ceux créés à la main dans leur ordre actuel.
 */
export function orderGrades(grades: RankedGrade[]): string[] {
  const linked = grades
    .filter((g) => g.rolePosition !== null)
    .sort((a, b) => (b.rolePosition ?? 0) - (a.rolePosition ?? 0));
  const manual = grades.filter((g) => g.rolePosition === null).sort((a, b) => a.rank - b.rank);
  return [...linked, ...manual].map((g) => g.id);
}

async function rerankGrades(tx: Transaction) {
  const grades = await tx.grade.findMany({
    select: { id: true, rank: true, discordRole: { select: { position: true } } },
  });
  const order = orderGrades(
    grades.map((g) => ({ id: g.id, rank: g.rank, rolePosition: g.discordRole?.position ?? null })),
  );
  for (const [rank, id] of order.entries()) {
    const current = grades.find((g) => g.id === id);
    if (current?.rank !== rank) await tx.grade.update({ where: { id }, data: { rank } });
  }
}

/** Nom libre pour un grade : « Soldat », sinon « Soldat (2) »… (les noms de grade sont uniques). */
async function freeGradeName(tx: Transaction, name: string, gradeId?: string) {
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? name : `${name} (${n})`;
    const taken = await tx.grade.findUnique({ where: { name: candidate }, select: { id: true } });
    if (!taken || taken.id === gradeId) return candidate;
  }
}

/**
 * Remplace la copie des rôles par la liste envoyée par le bot. Un rôle disparu de Discord
 * libère son grade (droits conservés) ; un grade lié reprend le nom et l'ordre de son rôle.
 */
export async function syncDiscordRoles(prisma: Prisma, roles: DiscordRole[]) {
  await prisma.$transaction(async (tx) => {
    await tx.discordRole.deleteMany({ where: { id: { notIn: roles.map((r) => r.id) } } });
    for (const { id, ...data } of roles) {
      await tx.discordRole.upsert({ where: { id }, create: { id, ...data }, update: data });
    }
    const linked = await tx.grade.findMany({
      where: { discordRoleId: { not: null } },
      select: { id: true, name: true, discordRole: { select: { name: true } } },
    });
    for (const grade of linked) {
      const roleName = grade.discordRole?.name;
      if (!roleName || roleName === grade.name) continue;
      const name = await freeGradeName(tx, roleName, grade.id);
      await tx.grade.update({ where: { id: grade.id }, data: { name } });
    }
    await rerankGrades(tx);
  });
}

/**
 * Rôles cochés = grades. Un rôle nouvellement coché reprend un grade du même nom créé à la main
 * (ses droits sont gardés) ou en crée un ; un rôle décoché supprime son grade.
 */
export async function chooseGradeRoles(prisma: Prisma, roleIds: string[]) {
  await prisma.$transaction(async (tx) => {
    const roles = await tx.discordRole.findMany({ where: { id: { in: roleIds } } });
    await tx.grade.deleteMany({
      where: { discordRoleId: { not: null, notIn: roles.map((r) => r.id) } },
    });
    for (const role of roles) {
      const existing = await tx.grade.findUnique({ where: { discordRoleId: role.id } });
      if (existing) continue;
      const sameName = await tx.grade.findUnique({ where: { name: role.name } });
      if (sameName && !sameName.discordRoleId) {
        await tx.grade.update({ where: { id: sameName.id }, data: { discordRoleId: role.id } });
      } else {
        await tx.grade.create({
          data: {
            name: await freeGradeName(tx, role.name),
            rank: 0,
            permissions: [],
            discordRoleId: role.id,
          },
        });
      }
    }
    await rerankGrades(tx);
  });
}
