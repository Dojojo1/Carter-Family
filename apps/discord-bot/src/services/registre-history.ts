import type {
  DiscordChannelsSyncResponse,
  RegistreMovementResponse,
} from '@carter-family/contracts';

import type { MessageLike, RegistreQueue } from './registre.js';

/** Taille d'une page d'historique Discord (maximum permis par l'API). */
export const HISTORY_PAGE_SIZE = 100;

/** Avant le premier message possible : lire un salon depuis le début. */
const FROM_START = '0';

type HistorySummary = Record<RegistreMovementResponse['status'], number>;
type WarehouseChannel = DiscordChannelsSyncResponse['warehouseChannels'][number];

interface RegistreHistoryOptions {
  queue: Pick<RegistreQueue, 'push'>;
  /** Une page de messages d'un salon postés après `after`, dans n'importe quel ordre. */
  readPage: (channelId: string, after: string) => Promise<MessageLike[]>;
  onRead: (channelId: string, summary: HistorySummary) => void;
  /** Salon relu jusqu'à ce message par la vérification : le site le retient (ADR 0039). */
  onChecked?: (channelId: string, messageId: string) => Promise<unknown>;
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
  onChecked,
  onError,
}: RegistreHistoryOptions) {
  const started = new Set<string>();
  let rereading = false;
  // Vérifiés depuis la dernière synchronisation des salons, qui ne les connaît pas encore.
  const checked = new Map<string, string>();

  /** Lit le salon après `after` ; rend le dernier message lu (null si aucun). */
  async function readChannel(id: string, from: string): Promise<string | null> {
    const summary: HistorySummary = { recorded: 0, duplicate: 0, ignored: 0 };
    let newestRead: string | null = null;
    let after = from;
    for (;;) {
      const page = (await readPage(id, after)).sort(byId);
      for (const message of page) {
        const result = await queue.push(message);
        if (result) summary[result.status] += 1;
      }
      const newest = page.at(-1);
      if (newest) newestRead = newest.id;
      if (page.length < HISTORY_PAGE_SIZE || !newest) break;
      after = newest.id;
    }
    onRead(id, summary);
    return newestRead;
  }

  return {
    /** Lit les salons pas encore lus depuis le démarrage ; se termine quand tous sont lus. */
    read(channels: readonly WarehouseChannel[]) {
      const fresh = channels.filter((channel) => !started.has(channel.id));
      for (const channel of fresh) started.add(channel.id);
      return Promise.all(
        fresh.map((channel) =>
          readChannel(channel.id, channel.lastMessageId ?? FROM_START).catch((error: unknown) => {
            // Réessayé à la prochaine synchronisation des salons.
            started.delete(channel.id);
            onError(error);
          }),
        ),
      );
    },
    /**
     * Vérification des coffres (bouton « Relire les registres », ADR 0039) : relit chaque salon
     * depuis le dernier message déjà vérifié (tout le salon la première fois) et rattrape les
     * messages manqués au milieu, que la reprise au démarrage ne revoit jamais. Un salon après
     * l'autre ; une seule vérification à la fois.
     */
    async rereadAll(channels: readonly WarehouseChannel[]) {
      if (rereading) return;
      rereading = true;
      try {
        for (const channel of channels) {
          try {
            const from = checked.get(channel.id) ?? channel.checkedMessageId ?? FROM_START;
            const newest = await readChannel(channel.id, from);
            if (newest) {
              await onChecked?.(channel.id, newest);
              checked.set(channel.id, newest);
            }
          } catch (error) {
            onError(error);
          }
        }
      } finally {
        rereading = false;
      }
    },
  };
}
