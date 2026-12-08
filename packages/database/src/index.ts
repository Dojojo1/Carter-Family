import { Pool } from 'pg';
import { createLogger } from '@carter-family/logger';

export interface DatabaseConnection {
  checkReadiness(): Promise<void>;
  close(): Promise<void>;
}

/**
 * Sonde technique uniquement. Aucun accès métier ne doit être ajouté ici :
 * le schéma Prisma sera enrichi lorsque les premiers domaines seront validés.
 * Le pool est paresseux : sa création n'ouvre aucune connexion.
 */
export function createDatabase(connectionString: string): DatabaseConnection {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL must use PostgreSQL.');
  }

  const pool = new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 2_000,
    query_timeout: 2_000,
    idleTimeoutMillis: 10_000,
    allowExitOnIdle: true,
  });

  // pg émet les erreurs idle : journaliser sans exposer la charge utile sensible.
  const logger = createLogger('info').child({ service: 'database' });
  pool.on('error', () => {
    logger.warn({ code: 'DATABASE_IDLE_CONNECTION_FAILED' }, 'Idle database connection failed.');
  });

  return {
    async checkReadiness() {
      await pool.query('SELECT 1');
    },
    async close() {
      await pool.end();
    },
  };
}
