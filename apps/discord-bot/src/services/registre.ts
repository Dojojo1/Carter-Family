import type { RegistreMovement } from '@carter-family/contracts';

import { isTemporaryApiError, type ApiClient } from './api-client.js';

/** Ce que le bot lit d'un embed Discord. */
export interface EmbedLike {
  title: string | null;
  description: string | null;
}

// « **Alexandre Carter** a retiré 5x Kit de réparation » (accents facultatifs).
const LINE = /^\*\*(.+?)\*\*\s+a\s+(retir[ée]|d[ée]pos[ée])\s+(\d{1,7})\s*x\s*(.+?)\s*$/i;

/** Lit une ligne de registre d'entrepôt ; `null` si l'embed n'en est pas une. */
export function parseRegistreEmbed(
  embed: EmbedLike,
): Pick<RegistreMovement, 'actorName' | 'kind' | 'quantity' | 'itemName'> | null {
  if (!embed.title?.toLowerCase().includes('registre') || !embed.description) return null;
  const match = LINE.exec(embed.description.trim());
  if (!match) return null;
  const [, actorName = '', verb = '', quantity = '0', itemName = ''] = match;
  const parsed = Number(quantity);
  if (!actorName.trim() || !itemName.trim() || parsed < 1) return null;
  return {
    actorName: actorName.trim().slice(0, 80),
    kind: verb.toLowerCase().startsWith('retir') ? 'WITHDRAW' : 'DEPOSIT',
    quantity: parsed,
    itemName: itemName.trim().slice(0, 80),
  };
}

export interface MessageLike {
  id: string;
  channelId: string;
  /** Nom du salon (« entrepot-drogue-01 »), quand il en a un. */
  channelName?: string | null;
  createdAt: Date;
  embeds: readonly EmbedLike[];
}

/** Transmet au site chaque ligne de registre du message ; ne répond jamais dans Discord. */
export async function forwardRegistreMessage(
  message: MessageLike,
  api: Pick<ApiClient, 'postRegistreMovement'>,
) {
  const results = [];
  const { channelName } = message;
  for (const embed of message.embeds) {
    const line = parseRegistreEmbed(embed);
    if (!line) continue;
    results.push(
      await api.postRegistreMovement({
        ...line,
        channelId: message.channelId,
        ...(channelName ? { channelName: channelName.slice(0, 100) } : {}),
        messageId: message.id,
        at: message.createdAt.toISOString(),
      }),
    );
    // Un message de registre ne porte qu'une ligne ; l'identifiant du message sert de clé unique.
    break;
  }
  return results;
}

export interface RetryOptions {
  /** Délai entre deux essais quand le site est en panne passagère. */
  retryMs?: number;
  /** Appelé au premier échec passager d'un message, avant d'attendre. */
  onWaiting?: (error: unknown) => void;
}

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    // Ne retient pas l'arrêt du bot : un message en attente est rattrapé au démarrage suivant.
    setTimeout(resolve, ms).unref();
  });

/** Comme `forwardRegistreMessage`, mais attend que le site revienne au lieu d'abandonner. */
export async function forwardWithRetry(
  message: MessageLike,
  api: Pick<ApiClient, 'postRegistreMovement'>,
  { retryMs = 30_000, onWaiting }: RetryOptions = {},
) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await forwardRegistreMessage(message, api);
    } catch (error) {
      if (!isTemporaryApiError(error)) throw error;
      if (attempt === 0) onWaiting?.(error);
      await pause(retryMs);
    }
  }
}

/**
 * File des registres reçus en direct : un message à la fois, dans l'ordre d'arrivée. Si le site est
 * en panne, le message attend et ceux d'après restent derrière lui ; tout part quand il revient.
 */
export function createRegistreQueue(
  api: Pick<ApiClient, 'postRegistreMovement'>,
  { onError, ...retry }: RetryOptions & { onError: (error: unknown) => void },
) {
  let queue = Promise.resolve();
  return {
    push(message: MessageLike) {
      queue = queue.then(() =>
        forwardWithRetry(message, api, retry).then(() => undefined, onError),
      );
      return queue;
    },
  };
}
