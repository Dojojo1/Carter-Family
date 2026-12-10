import type { DiscordChannel, DiscordChannelsSyncResponse } from '@carter-family/contracts';

import { isTemporaryApiError, type ApiClient } from './api-client.js';

/** Ce que le bot lit d'un salon Discord (sous-ensemble de `GuildChannel` de discord.js). */
export interface GuildChannelLike {
  id: string;
  name: string;
  /** Salon texte : seul type où un registre peut écrire. */
  isText: boolean;
}

/** Salons à envoyer au site : les salons texte seulement ; le site choisit lesquels sont des coffres. */
export function toDiscordChannels(channels: Iterable<GuildChannelLike>): DiscordChannel[] {
  return [...channels]
    .filter((channel) => channel.isText && channel.name.trim())
    .slice(0, 500)
    .map(({ id, name }) => ({ id, name: name.trim().slice(0, 100) }));
}

interface ChannelSyncOptions {
  api: Pick<ApiClient, 'putDiscordChannels'>;
  /** Lit les salons actuels du serveur. */
  readChannels: () => Promise<Iterable<GuildChannelLike>>;
  onError: (error: unknown) => void;
  /** Reçoit le nombre de coffres et les salons reliés à un coffre. */
  onSynced: (result: DiscordChannelsSyncResponse) => void;
  /** Regroupe une rafale de changements (plusieurs salons créés d'un coup) en un seul envoi. */
  delayMs?: number;
  /** Délai avant un nouvel essai quand le site est en panne passagère. */
  retryMs?: number;
}

/** Envoie la liste des salons au site (ADR 0014), au plus une fois par rafale de changements. */
export function createChannelSync({
  api,
  readChannels,
  onError,
  onSynced,
  delayMs = 2_000,
  retryMs = 30_000,
}: ChannelSyncOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function syncNow() {
    try {
      onSynced(await api.putDiscordChannels(toDiscordChannels(await readChannels())));
    } catch (error) {
      onError(error);
      // Site en redémarrage : réessayer plus tard, sans retenir l'arrêt du bot.
      if (isTemporaryApiError(error)) wait(retryMs);
    }
  }

  function wait(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), ms);
    timer.unref();
  }

  return {
    syncNow,
    schedule() {
      wait(delayMs);
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
