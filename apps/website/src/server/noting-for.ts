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

/**
 * Ce qu'il faut aux pages où l'on note (Mes actions, Braquages) : pour qui on note, les autres
 * membres à compter avec lui, et la liste « Je note pour » d'un propriétaire. Une seule lecture des
 * membres actifs sert aux deux listes.
 */
export async function loadNoting(
  prisma: Database,
  account: { isOwner: boolean; memberId: string | null },
) {
  const [other, active] = await Promise.all([
    notingFor(prisma, account),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true, avatarId: true },
    }),
  ]);
  const doerId = other?.id ?? account.memberId;
  return {
    other,
    doerId,
    current: other && { id: other.id, name: other.rpName },
    people: active
      .filter((m) => m.id !== doerId)
      .map((m) => ({ id: m.id, name: m.rpName, avatarId: m.avatarId })),
    choices: account.isOwner
      ? active.filter((m) => m.id !== account.memberId).map((m) => ({ id: m.id, name: m.rpName }))
      : [],
  };
}
