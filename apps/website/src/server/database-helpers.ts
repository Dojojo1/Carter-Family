import { Prisma } from '@carter-family/database';

// Valeurs d'énumération utilisées par les actions (la base ne s'importe que depuis src/server).
export {
  ActivityKind,
  ItemCategory,
  ItemRule,
  MemberStatus,
  MoneyKind,
} from '@carter-family/database';

/** Violation d'unicité (identifiant ou nom de grade déjà pris). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
