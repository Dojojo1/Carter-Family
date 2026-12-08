import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

export type { Account, Grade, Member } from './generated/prisma/client.js';
export {
  ActivityKind,
  EventScope,
  ItemCategory,
  ItemRule,
  LedgerKind,
  MemberStatus,
  MoneyKind,
  MovementKind,
  MovementSource,
  Prisma,
  ReviewStatus,
} from './generated/prisma/client.js';

export interface DatabaseConnection {
  prisma: PrismaClient;
  checkReadiness(): Promise<void>;
  close(): Promise<void>;
}

/** Connexion paresseuse : sa création n'ouvre aucune connexion réseau. */
/** `maxConnections` : 1 pour la base locale `prisma dev`, qui n'accepte qu'une connexion. */
export function createDatabase(
  connectionString: string,
  { maxConnections = 5 }: { maxConnections?: number } = {},
): DatabaseConnection {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL must use PostgreSQL.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: maxConnections,
      connectionTimeoutMillis: 5_000,
      // Connexion rendue vite quand rien ne se passe : utile avec la base locale à connexion unique.
      idleTimeoutMillis: maxConnections === 1 ? 1_000 : 10_000,
    }),
  });

  return {
    prisma,
    async checkReadiness() {
      await prisma.$queryRaw`SELECT 1`;
    },
    async close() {
      await prisma.$disconnect();
    },
  };
}
