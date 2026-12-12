/**
 * Au démarrage du serveur : les comptes prennent le nom RP de leur personnage (ADR 0017), puis le
 * compte propriétaire est créé depuis les variables de Coolify si aucun n'existe (ADR 0015), et la
 * sauvegarde hebdomadaire est programmée (ADR 0021).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const [{ getDatabase }, { bootstrapOwner }, { syncLoginNames }, { startBackupSchedule }] =
    await Promise.all([
      import('./server/database'),
      import('./server/owner'),
      import('./server/member-account'),
      import('./server/backup-run'),
    ]);
  try {
    const database = getDatabase();
    if (!database) return;
    if (startBackupSchedule(database.prisma)) console.info('Weekly backup scheduled.');
    const skipped = await syncLoginNames(database.prisma);
    if (skipped > 0) console.warn(`${skipped} account(s) kept their login: RP name already taken.`);
    if (!process.env.GESTION_OWNER && !process.env.GESTION_OWNER_PASSWORD) return;
    const result = await bootstrapOwner(database.prisma, process.env);
    if (result === 'created') console.info('Owner account created from GESTION_OWNER.');
    if (result === 'invalid')
      console.warn('GESTION_OWNER or GESTION_OWNER_PASSWORD is invalid: owner not created.');
  } catch {
    console.error('Account start-up tasks failed (database unavailable).');
  }
}
