import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_DURATION_SECONDS = 60 * 60 * 12;

interface SessionPayload {
  sub: string;
  exp: number;
}

function sign(data: string, secret: string) {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

/** Jeton signé (HMAC-SHA256) : `<données>.<signature>`. Ne contient que l'id du compte. */
export function createSessionToken(accountId: string, secret: string, now = Date.now()) {
  const payload: SessionPayload = {
    sub: accountId,
    exp: Math.floor(now / 1000) + SESSION_DURATION_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${data}.${sign(data, secret)}`;
}

/** Id du compte si le jeton est intact et non expiré, sinon null. */
export function readSessionToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token) return null;
  const [data, signature] = token.split('.');
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data, secret));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(data, 'base64url').toString(),
    ) as Partial<SessionPayload>;
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    if (payload.exp * 1000 <= now) return null;
    return payload.sub;
  } catch {
    return null;
  }
}
