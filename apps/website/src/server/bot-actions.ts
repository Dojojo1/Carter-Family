import 'server-only';
import { randomBytes } from 'node:crypto';
import {
  type BotActionRefusal,
  botActionResultSchema,
  type BotNotice,
} from '@carter-family/contracts';
import { z } from 'zod';

// Ordres du site au bot, par sa porte privée sur le réseau interne (ADR 0036).

const TIMEOUT_MS = 20_000;

export interface BotDoor {
  url: string;
  credential: string;
}

/** Adresse interne et clé de la porte du bot ; null sans elles (le bot poste alors à son passage). */
export function botDoor(environment: NodeJS.ProcessEnv = process.env): BotDoor | null {
  const url = z.url({ protocol: /^https?$/ }).safeParse(environment.BOT_ACTION_URL);
  const credential = z.string().min(32).safeParse(environment.BOT_ACTION_CREDENTIAL);
  if (!url.success || !credential.success) return null;
  return { url: new URL(url.data).origin, credential: credential.data };
}

const REFUSALS: Record<BotActionRefusal, string> = {
  CHANNEL_UNAVAILABLE: 'Salon introuvable, ou le bot ne le voit pas : vérifie son identifiant.',
  MISSING_PERMISSIONS: 'Le bot n’a pas le droit d’écrire dans ce salon.',
  DISCORD_ERROR: 'Discord a refusé le message, réessaie.',
};

/** `offline` : le bot n'a pas répondu (éteint, redémarrage) ; le message n'est pas posté. */
export type BotActionOutcome = { ok: true } | { error: string } | { offline: true };

/** Demande au bot de poster un message ; le numéro d'ordre évite toute double publication. */
export async function postThroughBot(
  notice: BotNotice,
  door: BotDoor,
  fetchRequest: typeof fetch = fetch,
): Promise<BotActionOutcome> {
  let payload: unknown;
  try {
    const response = await fetchRequest(`${door.url}/actions/post`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${door.credential}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ nonce: randomBytes(12).toString('hex'), notice }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'error',
    });
    if (response.status === 401)
      return { error: 'Clé refusée par le bot : vérifie BOT_ACTION_CREDENTIAL.' };
    if (!response.ok) return { error: 'Le bot a refusé la demande.' };
    payload = await response.json();
  } catch {
    return { offline: true };
  }
  const result = botActionResultSchema.safeParse(payload);
  if (!result.success) return { error: 'Réponse du bot illisible.' };
  return result.data.ok ? { ok: true } : { error: REFUSALS[result.data.refusal] };
}
