import type { Prisma } from '@carter-family/database';
import { generatePassword, hashPassword } from './password';

/**
 * Crée le compte d'un membre, dans la transaction donnée, avec un mot de passe provisoire à
 * transmettre : il devra être changé à la première connexion (ADR 0016).
 */
export async function createMemberLogin(
  tx: Prisma.TransactionClient,
  username: string,
  memberId: string,
) {
  const password = generatePassword();
  await tx.account.create({
    data: { username, memberId, passwordHash: await hashPassword(password) },
  });
  return password;
}
