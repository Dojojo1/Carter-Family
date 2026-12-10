import type { RegistreMovementResponse } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';
import { forwardWithRetry, type MessageLike, type RetryOptions } from './registre.js';

/** Taille d'une page d'historique Discord (maximum permis par l'API). */
export const HISTORY_PAGE_SIZE = 100;

/** Avant le premier message possible : lire un salon depuis le début. */
const FROM_START = '0';

export type HistorySummary = Record<RegistreMovementResponse['status'], number>;

export interface WarehouseChannel {
  id: string;
  /** Dernier message de registre déjà enregistré par le site. */
  lastMessageId?: string | undefined;
}

interface RegistreHistoryOptions {
  api: Pick<ApiClient, 'postRegistreMovement'>;
  /** Une page de messages d'un salon postés après `after`, dans n'importe quel ordre. */
  readPage: (channelId: string, after: string) => Promise<MessageLike[]>;
  onRead: (channelId: string, summary: HistorySummary) => void;
  onError: (error: unknown) => void;
  retry?: RetryOptions;
}

const byId = (a: MessageLike, b: MessageLike) => {
  const difference = BigInt(a.id) - BigInt(b.id);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
};

/**
 * Rattrape les registres postés pendant que le bot était éteint : lit chaque salon de coffre après
 * son dernier message enregistré (tout le salon la première fois), du plus ancien au plus récent
 * (l'emplacement final d'une arme suit son dernier mouvement). Une fois par salon et par démarrage,
 * un salon à la fois ; le site ignore un message déjà enregistré.
 */
export function createRegistreHistory({
  api,
  readPage,
  onRead,
  onError,
  retry,
}: RegistreHistoryOptions) {
  const started = new Set<string>();
  let queue = Promise.resolve();

  async function readChannel({ id, lastMessageId }: WarehouseChannel) {
    const summary: HistorySummary = { recorded: 0, duplicate: 0, ignored: 0 };
    let after = lastMessageId ?? FROM_START;
    for (;;) {
      const page = (await readPage(id, after)).sort(byId);
      for (const message of page) {
        for (const result of await forwardWithRetry(message, api, retry)) {
          summary[result.status] += 1;
        }
      }
      const newest = page.at(-1);
      if (page.length < HISTORY_PAGE_SIZE || !newest) break;
      after = newest.id;
    }
    onRead(id, summary);
  }

  return {
    /** Ajoute à la file les salons pas encore lus depuis le démarrage ; renvoie la fin de la file. */
    read(channels: readonly WarehouseChannel[]) {
      for (const channel of channels) {
        if (started.has(channel.id)) continue;
        started.add(channel.id);
        queue = queue.then(() =>
          readChannel(channel).catch((error: unknown) => {
            // Réessayé à la prochaine synchronisation des salons.
            started.delete(channel.id);
            onError(error);
          }),
        );
      }
      return queue;
    },
  };
}
