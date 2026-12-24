import 'server-only';
import type { BotNotice } from '@carter-family/contracts';
import { z } from 'zod';

// Le site poste lui-même le bouton de recrutement et les tests, au nom du bot (ADR 0036).

const DISCORD_API = 'https://discord.com/api/v10';
const TIMEOUT_MS = 15_000;

/** Clé du bot donnée au site ; null sans elle (le bot poste alors à son prochain passage). */
export function siteBotToken(): string | null {
  const parsed = z
    .string()
    .min(20)
    .regex(/^[\w.-]+$/)
    .safeParse(process.env.DISCORD_BOT_TOKEN);
  return parsed.success ? parsed.data : null;
}

/**
 * Corps du message au format de Discord, comme le bot le poste : mentions demandées au-dessus,
 * encadré, image jointe et bouton. Seules les mentions demandées peuvent prévenir quelqu'un.
 */
export function discordMessageBody(notice: BotNotice) {
  const role = notice.mentionRoleId;
  const user = notice.mentionUserId;
  const mentions = [role && `<@&${role}>`, user && `<@${user}>`].filter(Boolean).join(' ');
  const content = [mentions, notice.content].filter(Boolean).join('\n');
  return {
    ...(content ? { content } : {}),
    embeds: notice.embed ? [notice.embed] : [],
    ...(notice.image ? { attachments: [{ id: 0, filename: notice.image.name }] } : {}),
    ...(notice.button
      ? {
          components: [
            {
              type: 1,
              components: [
                {
                  type: 2,
                  style: notice.button.style,
                  custom_id: notice.button.id,
                  label: notice.button.label,
                },
              ],
            },
          ],
        }
      : {}),
    allowed_mentions: { parse: [], roles: role ? [role] : [], users: user ? [user] : [] },
  };
}

/** Réponse de Discord → phrase pour Réglages. */
function failure(status: number): string {
  if (status === 401) return 'Clé du bot refusée : vérifie DISCORD_BOT_TOKEN dans Coolify (site).';
  if (status === 403) return 'Le bot n’a pas le droit d’écrire dans ce salon.';
  if (status === 404) return 'Salon introuvable : vérifie son identifiant.';
  return 'Discord n’a pas accepté le message, réessaie.';
}

/** Poste un message dans un salon ; renvoie la raison de l'échec, ou null s'il est posté. */
export async function postToChannel(
  notice: BotNotice,
  token: string,
  fetchRequest: typeof fetch = fetch,
): Promise<string | null> {
  if (notice.to.type !== 'channel') return 'Seuls les salons sont pris en charge.';
  const body = JSON.stringify(discordMessageBody(notice));
  let payload: BodyInit = body;
  const headers: Record<string, string> = { authorization: `Bot ${token}` };
  if (notice.image) {
    // image jointe : envoi en plusieurs parties, le JSON dans `payload_json`
    const form = new FormData();
    form.set('payload_json', body);
    form.set(
      'files[0]',
      new Blob([Buffer.from(notice.image.data, 'base64')], { type: 'image/png' }),
      notice.image.name,
    );
    payload = form;
  } else {
    headers['content-type'] = 'application/json';
  }
  try {
    const response = await fetchRequest(`${DISCORD_API}/channels/${notice.to.id}/messages`, {
      method: 'POST',
      headers,
      body: payload,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'error',
    });
    return response.ok ? null : failure(response.status);
  } catch {
    return 'Discord ne répond pas, réessaie dans un instant.';
  }
}

/** Poste les messages l'un après l'autre ; s'arrête au premier refus. */
export async function postAll(notices: BotNotice[], token: string): Promise<string | null> {
  for (const notice of notices) {
    const error = await postToChannel(notice, token);
    if (error) return error;
  }
  return null;
}
