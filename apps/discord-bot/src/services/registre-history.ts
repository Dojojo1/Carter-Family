import type { RegistreMovementResponse } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';
import { forwardRegistreMessage, parseRegistreEmbed, type MessageLike } from './registre.js';

/** Taille d'une page d'historique Discord (maximum permis par l'API). */
export const HISTORY_PAGE_SIZE = 100;

export type HistorySummary = Record<RegistreMovementResponse['status'], number>;

interface RegistreHistoryOptions {
  api: Pick<ApiClient, 'postRegistreMovement'>;
  /** Une page de messages d'un salon, du plus récent au plus ancien, avant `before` s'il est donné. */
  readPage: (channelId: string, before?: string) => Promise<MessageLike[]>;
  onRead: (channelId: string, summary: HistorySummary) => void;
  onError: (error: unknown) => void;
}

/**
 * Relit l'historique des registres d'un coffre et l'envoie au site, du plus ancien au plus récent
 * (l'emplacement final d'une arme suit son dernier mouvement). Le site ignore les messages déjà
 * enregistrés : relire un salon ne compte rien deux fois. Chaque salon est relu une fois par
 * démarrage du bot, un salon à la fois.
 */
export function createRegistreHistory({ api, readPage, onRead, onError }: RegistreHistoryOptions) {
  const started = new Set<string>();
  let queue = Promise.resolve();

  async function readChannel(channelId: string) {
    const lines: MessageLike[] = [];
    let before: string | undefined;
    for (;;) {
      const page = await readPage(channelId, before);
      lines.push(...page.filter((message) => message.embeds.some(parseRegistreEmbed)));
      const oldest = page.at(-1);
      if (page.length < HISTORY_PAGE_SIZE || !oldest) break;
      before = oldest.id;
    }
    const summary: HistorySummary = { recorded: 0, duplicate: 0, ignored: 0 };
    for (const message of lines.reverse()) {
      for (const result of await forwardRegistreMessage(message, api)) summary[result.status] += 1;
    }
    onRead(channelId, summary);
  }

  return {
    /** Ajoute à la file les salons pas encore relus ; renvoie la fin de la file. */
    read(channelIds: readonly string[]) {
      for (const channelId of channelIds) {
        if (started.has(channelId)) continue;
        started.add(channelId);
        queue = queue.then(() =>
          readChannel(channelId).catch((error: unknown) => {
            // Réessayé à la prochaine synchronisation des salons.
            started.delete(channelId);
            onError(error);
          }),
        );
      }
      return queue;
    },
  };
}
