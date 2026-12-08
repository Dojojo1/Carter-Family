import { MemberStatus, Prisma } from '@carter-family/database';

export { MemberStatus };

/** Violation d'unicité (identifiant ou nom de grade déjà pris). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
