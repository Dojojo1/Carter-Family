/**
 * Au démarrage du serveur : crée le compte propriétaire depuis les variables de Coolify si aucun
 * n'existe encore (ADR 0015). Sans ces variables, rien ne se passe.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (!process.env.GESTION_OWNER && !process.env.GESTION_OWNER_PASSWORD) return;
  const [{ getDatabase }, { bootstrapOwner }] = await Promise.all([
    import('./server/database'),
    import('./server/owner'),
  ]);
  try {
    const database = getDatabase();
    if (!database) return;
    const result = await bootstrapOwner(database.prisma, process.env);
    if (result === 'created') console.info('Owner account created from GESTION_OWNER.');
    if (result === 'invalid')
      console.warn('GESTION_OWNER or GESTION_OWNER_PASSWORD is invalid: owner not created.');
  } catch {
    console.error('Owner account could not be created (database unavailable).');
  }
}
