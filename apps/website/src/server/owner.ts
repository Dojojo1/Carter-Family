import type { Database, Transaction } from '@carter-family/database';
import { hashPassword } from './password';
import { PERMISSIONS } from './permissions';
import { usernameSchema } from './username';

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

/**
 * Un propriétaire ne peut être retiré (compte ou membre supprimé) que par un autre propriétaire,
 * et jamais le dernier : il en reste toujours un.
 */
export async function isProtectedOwner(
  tx: Transaction,
  viewer: { isOwner: boolean },
  target: { id: string; isOwner: boolean },
) {
  if (!target.isOwner) return false;
  if (!viewer.isOwner) return true;
  return (await tx.account.count({ where: { isOwner: true, id: { not: target.id } } })) === 0;
}

/** Grades par défaut si aucun n'existe, puis le compte propriétaire, à changer à la connexion. */
export async function writeOwner(prisma: Database, username: string, password: string) {
  const passwordHash = await hashPassword(password);
  // Tout ou rien : jamais de grades créés sans le compte.
  await prisma.$transaction(async (tx) => {
    if ((await tx.grade.count()) === 0) {
      await tx.grade.createMany({
        data: DEFAULT_GRADES.map((grade, rank) => ({ ...grade, rank })),
      });
    }
    await tx.account.upsert({
      where: { username },
      create: { username, passwordHash, isOwner: true, mustChangePassword: true },
      update: { passwordHash, isOwner: true, mustChangePassword: true },
    });
  });
}

/**
 * Premier démarrage en ligne (ADR 0015) : `GESTION_OWNER` et `GESTION_OWNER_PASSWORD` créent le
 * propriétaire tant qu'aucun n'existe. Ensuite elles sont sans effet : un compte n'est jamais écrasé.
 * Les journaux ne contiennent ni l'identifiant ni le mot de passe.
 */
export async function bootstrapOwner(prisma: Database, environment: NodeJS.ProcessEnv) {
  const username = usernameSchema.safeParse(environment.GESTION_OWNER ?? '');
  const password = environment.GESTION_OWNER_PASSWORD ?? '';
  if (!environment.GESTION_OWNER && !password) return 'skipped';
  if (!username.success || password.length < 12) return 'invalid';
  if ((await prisma.account.count({ where: { isOwner: true } })) > 0) return 'exists';
  await writeOwner(prisma, username.data, password);
  return 'created';
}
