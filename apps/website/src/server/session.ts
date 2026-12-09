import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDatabase } from './database';
import { can, type Permission } from './permissions';
import { createSessionToken, readSessionToken, SESSION_DURATION_SECONDS } from './session-token';

const COOKIE = 'cf_session';

function secret(): string {
  const parsed = z.string().min(32).safeParse(process.env.SESSION_SECRET);
  if (!parsed.success) throw new Error('SESSION_SECRET must contain at least 32 characters');
  return parsed.data;
}

export function requireDatabase() {
  const database = getDatabase();
  if (!database) throw new Error('DATABASE_URL is not configured');
  return database.prisma;
}

export async function openSession(accountId: string) {
  (await cookies()).set(COOKIE, createSessionToken(accountId, secret()), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function closeSession() {
  (await cookies()).delete(COOKIE);
}

const ACCOUNT_FIELDS = {
  id: true,
  username: true,
  isOwner: true,
  mustChangePassword: true,
  memberId: true,
  grade: { select: { name: true, permissions: true } },
} as const;

/**
 * En local seulement (`GESTION_SANS_CONNEXION=1` et hors production) : sans session, on entre
 * directement avec le premier compte propriétaire. Ignoré par `next start` et en production.
 */
const skipLogin = () =>
  process.env.NODE_ENV !== 'production' && process.env.GESTION_SANS_CONNEXION === '1';

/** Compte connecté, relu en base à chaque requête : un changement de droits s'applique aussitôt. */
export async function currentAccount() {
  const accountId = readSessionToken((await cookies()).get(COOKIE)?.value, secret());
  if (!accountId) {
    if (!skipLogin()) return null;
    const owner = await requireDatabase().account.findFirst({
      where: { isOwner: true },
      orderBy: { createdAt: 'asc' },
      select: ACCOUNT_FIELDS,
    });
    return owner && { ...owner, mustChangePassword: false };
  }
  return requireDatabase().account.findUnique({ where: { id: accountId }, select: ACCOUNT_FIELDS });
}

export type CurrentAccount = NonNullable<Awaited<ReturnType<typeof currentAccount>>>;

/** À appeler en tête de chaque page et action protégée. */
export async function requireAccount(
  permission?: Permission,
  { allowPasswordChange = false } = {},
): Promise<CurrentAccount> {
  const account = await currentAccount();
  if (!account) redirect('/gestion/connexion');
  if (account.mustChangePassword && !allowPasswordChange) redirect('/gestion/mot-de-passe');
  if (permission && !can(account, permission)) redirect('/gestion?refus=1');
  return account;
}
