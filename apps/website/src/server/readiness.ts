import type { ReadinessResponse } from '@carter-family/contracts';

interface DatabaseProbe {
  checkReadiness(): Promise<void>;
}

/** État des dépendances activées ; la base absente n'empêche pas le site de fonctionner. */
export async function readReadiness(database: DatabaseProbe | null): Promise<ReadinessResponse> {
  if (!database) return { status: 'ready', checks: { database: 'disabled' } };
  try {
    await database.checkReadiness();
    return { status: 'ready', checks: { database: 'up' } };
  } catch {
    return { status: 'not_ready', checks: { database: 'down' } };
  }
}
