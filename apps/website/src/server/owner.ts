import type { DatabaseConnection } from '@carter-family/database';
import { z } from 'zod';
import { hashPassword } from './password';
import { PERMISSIONS } from './permissions';

type Prisma = DatabaseConnection['prisma'];

const DEFAULT_GRADES = [
  { name: 'Chef', permissions: PERMISSIONS.map((p) => p.key) },
  {
    name: 'Bras droit',
    permissions: [
      'members.view',
      'members.edit',
      'stock.view',
      'activities.declare',
      'transactions.declare',
      'accounting.view',
    ],
  },
  { name: 'Membre', permissions: ['members.view', 'stock.view', 'activities.declare'] },
];

export const ownerUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/);

/** Grades par défaut si aucun n'existe, puis le compte propriétaire, à changer à la connexion. */
export async function writeOwner(prisma: Prisma, username: string, password: string) {
  if ((await prisma.grade.count()) === 0) {
    await prisma.grade.createMany({
      data: DEFAULT_GRADES.map((grade, rank) => ({ ...grade, rank })),
    });
  }
  const passwordHash = await hashPassword(password);
  await prisma.account.upsert({
    where: { username },
    create: { username, passwordHash, isOwner: true, mustChangePassword: true },
    update: { passwordHash, isOwner: true, mustChangePassword: true },
  });
}

/**
 * Premier démarrage en ligne (ADR 0015) : `GESTION_OWNER` et `GESTION_OWNER_PASSWORD` créent le
 * propriétaire tant qu'aucun n'existe. Ensuite elles sont sans effet : un compte n'est jamais écrasé.
 * Les journaux ne contiennent ni l'identifiant ni le mot de passe.
 */
export async function bootstrapOwner(prisma: Prisma, environment: NodeJS.ProcessEnv) {
  const username = ownerUsernameSchema.safeParse(environment.GESTION_OWNER ?? '');
  const password = environment.GESTION_OWNER_PASSWORD ?? '';
  if (!environment.GESTION_OWNER && !password) return 'skipped';
  if (!username.success || password.length < 12) return 'invalid';
  if ((await prisma.account.count({ where: { isOwner: true } })) > 0) return 'exists';
  await writeOwner(prisma, username.data, password);
  return 'created';
}
