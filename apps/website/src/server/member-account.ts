import type { Database, Transaction } from '@carter-family/database';
import { generatePassword, hashPassword } from './password';
import { loginName } from './username';

/** Le nom de connexion vient du nom RP : deux noms qui s'écrivent pareil se heurtent. */
export const NAME_TAKEN = 'Un autre membre porte déjà ce nom (ou un nom qui s’écrit pareil).';

/**
 * Crée le compte d'un membre, dans la transaction donnée : il se connecte avec son nom RP et un
 * mot de passe provisoire à transmettre, à changer à la première connexion (ADR 0017).
 */
export async function createMemberLogin(tx: Transaction, member: { id: string; rpName: string }) {
  const password = generatePassword();
  await tx.account.create({
    data: {
      username: loginName(member.rpName),
      memberId: member.id,
      passwordHash: await hashPassword(password),
    },
  });
  return password;
}

/** Le nom de connexion suit le nom RP : à appeler après chaque changement de nom. */
export async function renameMemberLogin(tx: Transaction, member: { id: string; rpName: string }) {
  await tx.account.updateMany({
    where: { memberId: member.id },
    data: { username: loginName(member.rpName) },
  });
}

/**
 * Au démarrage : chaque compte relié prend le nom de connexion de son personnage. Un nom déjà pris
 * par un autre compte est laissé tel quel (signalé par le nombre renvoyé).
 */
export async function syncLoginNames(prisma: Database) {
  const accounts = await prisma.account.findMany({
    where: { memberId: { not: null } },
    select: { id: true, username: true, member: { select: { rpName: true } } },
  });
  let skipped = 0;
  for (const account of accounts) {
    const wanted = account.member && loginName(account.member.rpName);
    if (!wanted || wanted === account.username) continue;
    const taken = await prisma.account.findUnique({ where: { username: wanted } });
    if (taken) {
      skipped += 1;
      continue;
    }
    await prisma.account.update({ where: { id: account.id }, data: { username: wanted } });
  }
  return skipped;
}
