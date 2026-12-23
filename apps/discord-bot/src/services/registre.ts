import type { RegistreMovement, RegistreMovementResponse } from '@carter-family/contracts';

import { isTemporaryApiError, type ApiClient } from './api-client.js';

/** Ce que le bot lit d'un embed Discord. */
interface EmbedLike {
  title: string | null;
  description: string | null;
}

// « **Alexandre Carter** a retiré 5x Kit de réparation » (accents facultatifs).
const LINE = /^\*\*(.+?)\*\*\s+a\s+(retir[ée]|d[ée]pos[ée])\s+(\d{1,7})\s*x\s*(.+?)\s*$/i;

/**
 * Lit une ligne de registre d'entrepôt ; `null` si l'embed n'en est pas une. Le titre ne compte
 * pas : selon le coffre, c'est « Registre entrepôt » ou le nom du lieu (« Luna House »). Le site
 * ignore les salons qui ne sont pas reliés à un coffre.
 */
export function parseRegistreEmbed(
  embed: EmbedLike,
): Pick<RegistreMovement, 'actorName' | 'kind' | 'quantity' | 'itemName'> | null {
  if (!embed.description) return null;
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

/**
 * Transmet au site la ligne de registre du message (un message n'en porte qu'une ; son identifiant
 * sert de clé unique) ; `null` si le message n'en est pas une. Ne répond jamais dans Discord.
 */
export async function forwardRegistreMessage(
  message: MessageLike,
  api: Pick<ApiClient, 'postRegistreMovement'>,
): Promise<RegistreMovementResponse | null> {
  const line = message.embeds.map(parseRegistreEmbed).find((parsed) => parsed !== null);
  if (!line) return null;
  const { channelName } = message;
  return api.postRegistreMovement({
    ...line,
    channelId: message.channelId,
    ...(channelName ? { channelName: channelName.slice(0, 100) } : {}),
    messageId: message.id,
    at: message.createdAt.toISOString(),
  });
}

interface QueueOptions {
  onError: (error: unknown) => void;
  /** Appelé au premier échec passager d'un message, avant d'attendre le site. */
  onWaiting?: (error: unknown) => void;
  /** Délai entre deux essais quand le site est en panne passagère. */
  retryMs?: number;
}

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    // Ne retient pas l'arrêt du bot : un message en attente est rattrapé au démarrage suivant.
    setTimeout(resolve, ms).unref();
  });

/**
 * File unique des lignes de registre (en direct et rattrapage) : une à la fois. Si le site est en
 * panne passagère, la ligne attend son retour et les suivantes restent derrière elle. Un refus (4xx)
 * est signalé puis abandonné. `push` ne rejette jamais : il donne la réponse du site, ou `null`.
 */
export function createRegistreQueue(
  api: Pick<ApiClient, 'postRegistreMovement'>,
  { onError, onWaiting, retryMs = 30_000 }: QueueOptions,
) {
  async function send(message: MessageLike) {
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

  let tail: Promise<unknown> = Promise.resolve();
  return {
    push(message: MessageLike): Promise<RegistreMovementResponse | null> {
      const result = tail
        .then(() => send(message))
        .catch((error: unknown) => {
          onError(error);
          return null;
        });
      tail = result;
      return result;
    },
  };
}

export type RegistreQueue = ReturnType<typeof createRegistreQueue>;
