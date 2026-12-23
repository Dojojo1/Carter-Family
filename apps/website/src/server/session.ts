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

/**
 * Posé à la connexion, effacé par l'écran de chargement quand il a fini : la gestion ne joue le
 * chargement « piratage » qu'à la première entrée après chaque connexion (ADR 0012).
 */
export const BOOT_COOKIE = 'gestion-boot';

export async function openSession(accountId: string) {
  const jar = await cookies();
  const secure = process.env.NODE_ENV === 'production';
  jar.set(COOKIE, createSessionToken(accountId, secret()), {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  });
  // Lisible par la page (pas httpOnly) : elle l'efface à la fin du chargement. Sans valeur secrète.
  jar.set(BOOT_COOKIE, '1', { sameSite: 'lax', secure, path: '/gestion', maxAge: 600 });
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
  accessRevokedAt: true,
  member: { select: { grade: { select: { id: true, name: true, permissions: true } } } },
} as const;

type LoadedAccount = {
  member: { grade: { id: string; name: string; permissions: string[] } | null } | null;
};

/** Les droits d'un compte sont ceux du grade de son membre (ADR 0016). */
function withGrade<T extends LoadedAccount>({ member, ...account }: T) {
  return { ...account, grade: member?.grade ?? null };
}

/**
 * En local seulement (`GESTION_SANS_CONNEXION=1` et hors production) : sans session, on entre
 * directement avec le premier compte propriétaire. Ignoré par `next start` et en production.
 */
const skipLogin = () =>
  process.env.NODE_ENV !== 'production' && process.env.GESTION_SANS_CONNEXION === '1';

let localOwnerId: string | null = null;

/**
 * Compte de la session, par sa signature seule (sans lire la base), pour la présence (ADR 0031).
 * En local sans connexion, le compte propriétaire utilisé à la place.
 */
export async function sessionAccountId(): Promise<string | null> {
  const accountId = readSessionToken((await cookies()).get(COOKIE)?.value, secret());
  if (accountId || !skipLogin()) return accountId;
  // retenu : la base locale n'accepte qu'une connexion, pas une lecture toutes les 5 s
  localOwnerId ??= (await currentAccount())?.id ?? null;
  return localOwnerId;
}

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
    return owner && { ...withGrade(owner), mustChangePassword: false };
  }
  const account = await requireDatabase().account.findUnique({
    where: { id: accountId },
    select: ACCOUNT_FIELDS,
  });
  // Accès retiré par Discord (ADR 0019) : la session ne vaut plus rien, même encore valide.
  if (!account || isAccessRevoked(account)) return null;
  return withGrade(account);
}

/** Rôle Discord perdu ou serveur quitté ; jamais pour un propriétaire (ADR 0019). */
export function isAccessRevoked(account: { isOwner: boolean; accessRevokedAt: Date | null }) {
  return account.accessRevokedAt !== null && !account.isOwner;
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
