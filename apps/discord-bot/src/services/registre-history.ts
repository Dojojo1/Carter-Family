import type {
  DiscordChannelsSyncResponse,
  RegistreMovementResponse,
} from '@carter-family/contracts';

import type { MessageLike, RegistreQueue } from './registre.js';

/** Taille d'une page d'historique Discord (maximum permis par l'API). */
export const HISTORY_PAGE_SIZE = 100;

/** Avant le premier message possible : lire un salon depuis le début. */
const FROM_START = '0';

export type HistorySummary = Record<RegistreMovementResponse['status'], number>;
type WarehouseChannel = DiscordChannelsSyncResponse['warehouseChannels'][number];

interface RegistreHistoryOptions {
  queue: Pick<RegistreQueue, 'push'>;
  /** Une page de messages d'un salon postés après `after`, dans n'importe quel ordre. */
  readPage: (channelId: string, after: string) => Promise<MessageLike[]>;
  onRead: (channelId: string, summary: HistorySummary) => void;
  onError: (error: unknown) => void;
}

const byId = (a: MessageLike, b: MessageLike) => {
  const difference = BigInt(a.id) - BigInt(b.id);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
};

/**
 * Rattrape les registres postés pendant que le bot était éteint : lit chaque salon de coffre après
 * son dernier message enregistré (tout le salon la première fois) et passe les lignes dans la file
 * des registres. Une fois par salon et par démarrage ; réessayé si Discord échoue. Le site ignore un
 * message déjà enregistré et ne déplace pas une arme pour un mouvement plus ancien (ADR 0014).
 */
export function createRegistreHistory({
  queue,
  readPage,
  onRead,
  onError,
}: RegistreHistoryOptions) {
  const started = new Set<string>();

  async function readChannel({ id, lastMessageId }: WarehouseChannel) {
    const summary: HistorySummary = { recorded: 0, duplicate: 0, ignored: 0 };
    let after = lastMessageId ?? FROM_START;
    for (;;) {
      const page = (await readPage(id, after)).sort(byId);
      for (const message of page) {
        const result = await queue.push(message);
        if (result) summary[result.status] += 1;
      }
      const newest = page.at(-1);
      if (page.length < HISTORY_PAGE_SIZE || !newest) break;
      after = newest.id;
    }
    onRead(id, summary);
  }

  return {
    /** Lit les salons pas encore lus depuis le démarrage ; se termine quand tous sont lus. */
    read(channels: readonly WarehouseChannel[]) {
      const fresh = channels.filter((channel) => !started.has(channel.id));
      for (const channel of fresh) started.add(channel.id);
      return Promise.all(
        fresh.map((channel) =>
          readChannel(channel).catch((error: unknown) => {
            // Réessayé à la prochaine synchronisation des salons.
            started.delete(channel.id);
            onError(error);
          }),
        ),
      );
    },
  };
}
