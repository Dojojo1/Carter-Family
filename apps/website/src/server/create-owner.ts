/**
 * Crée le compte propriétaire (et des grades par défaut si aucun n'existe).
 * Usage : pnpm gestion:owner <identifiant>
 * Le mot de passe provisoire est affiché une seule fois ; il devra être changé à la connexion.
 */
import { createDatabase } from '@carter-family/database';
import { generatePassword, hashPassword } from './password';
import { PERMISSIONS } from './permissions';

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
      'justifications.manage',
      'accounting.view',
    ],
  },
  { name: 'Membre', permissions: ['members.view', 'stock.view', 'activities.declare'] },
];

const username = (process.argv[2] ?? '').trim().toLowerCase();
if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
  process.stderr.write(
    'Usage : pnpm gestion:owner <identifiant> (3 à 32 caractères a-z 0-9 . _ -)\n',
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  process.stderr.write('DATABASE_URL manquante (apps/website/.env).\n');
  process.exit(1);
}

const database = createDatabase(process.env.DATABASE_URL);
const { prisma } = database;
try {
  if ((await prisma.grade.count()) === 0) {
    await prisma.grade.createMany({
      data: DEFAULT_GRADES.map((grade, rank) => ({ ...grade, rank })),
    });
  }
  const password = generatePassword();
  const passwordHash = await hashPassword(password);
  await prisma.account.upsert({
    where: { username },
    create: { username, passwordHash, isOwner: true, mustChangePassword: true },
    update: { passwordHash, isOwner: true, mustChangePassword: true },
  });
  process.stdout.write(
    `Compte propriétaire « ${username} » prêt.\nMot de passe provisoire : ${password}\n` +
      'Connecte-toi sur /gestion/connexion : il te sera demandé de le changer.\n',
  );
} finally {
  await database.close();
}
