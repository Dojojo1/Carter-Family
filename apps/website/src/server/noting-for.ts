import 'server-only';
import { cookies } from 'next/headers';
import type { Database } from '@carter-family/database';

/** Membre pour qui un propriétaire note des actions (ADR 0026), gardé 12 h dans un cookie. */
export const NOTING_FOR_COOKIE = 'gestion-pour';
export const NOTING_FOR_SECONDS = 12 * 3600;

/**
 * Le membre pour qui ce compte note ses actions, ou null quand il les note pour lui-même.
 * Réservé aux propriétaires : pour tout autre compte, le cookie est ignoré.
 */
export async function notingFor(
  prisma: Database,
  account: { isOwner: boolean; memberId: string | null },
) {
  if (!account.isOwner) return null;
  const id = (await cookies()).get(NOTING_FOR_COOKIE)?.value;
  if (!id || id === account.memberId) return null;
  return prisma.member.findFirst({
    where: { id, status: { not: 'LEFT' } },
    select: { id: true, rpName: true, account: { select: { id: true } } },
  });
}
