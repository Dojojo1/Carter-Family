const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

/** Limite les essais de mot de passe par identifiant (mémoire du processus). */
export function isLoginBlocked(username: string, now = Date.now()): boolean {
  const entry = attempts.get(username);
  return !!entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS;
}

export function recordLoginFailure(username: string, now = Date.now()) {
  const entry = attempts.get(username);
  if (!entry || entry.resetAt <= now)
    attempts.set(username, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count += 1;
}

export function clearLoginFailures(username: string) {
  attempts.delete(username);
}
