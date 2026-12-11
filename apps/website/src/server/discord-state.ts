import 'server-only';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * Jeton `state` de l'OAuth Discord (ADR 0018) : aléatoire, gardé 10 minutes dans un cookie
 * `httpOnly` limité aux routes Discord, et comparé au retour pour refuser une connexion forcée.
 */
const STATE_COOKIE = 'cf_discord_state';
const STATE_PATH = '/gestion/discord';

export async function issueDiscordState() {
  const state = randomBytes(24).toString('base64url');
  (await cookies()).set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: STATE_PATH,
    maxAge: 600,
  });
  return state;
}

/** Vrai si `received` est le jeton émis ; le jeton est effacé dans tous les cas (usage unique). */
export async function consumeDiscordState(received: string | null) {
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: STATE_PATH });
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
