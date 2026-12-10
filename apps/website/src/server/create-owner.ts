/**
 * Crée le compte propriétaire (et des grades par défaut si aucun n'existe).
 * Usage : pnpm gestion:owner <identifiant>
 * Le mot de passe provisoire est affiché une seule fois ; il devra être changé à la connexion.
 */
import { createDatabase } from '@carter-family/database';
import { generatePassword } from './password';
import { writeOwner } from './owner';
import { USERNAME_RULE, usernameSchema } from './username';

const parsed = usernameSchema.safeParse(process.argv[2] ?? '');
if (!parsed.success) {
  process.stderr.write(`Usage : pnpm gestion:owner "<identifiant>". ${USERNAME_RULE}\n`);
  process.exit(1);
}
const username = parsed.data;
if (!process.env.DATABASE_URL) {
  process.stderr.write('DATABASE_URL manquante (apps/website/.env).\n');
  process.exit(1);
}

const database = createDatabase(process.env.DATABASE_URL);
const { prisma } = database;
try {
  const password = generatePassword();
  await writeOwner(prisma, username, password);
  process.stdout.write(
    `Compte propriétaire « ${username} » prêt.\nMot de passe provisoire : ${password}\n` +
      'Connecte-toi sur /gestion/connexion : il te sera demandé de le changer.\n',
  );
} finally {
  await database.close();
}
