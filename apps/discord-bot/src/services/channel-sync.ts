import type { DiscordChannel, DiscordChannelsSyncResponse } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';
import { createSync } from './sync.js';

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
  /** Reçoit le nombre de coffres et les salons reliés à un coffre. */
  onSynced: (result: DiscordChannelsSyncResponse) => void;
  onError: (error: unknown) => void;
  delayMs?: number;
}

/** Envoie la liste des salons au site (ADR 0014), au plus une fois par rafale de changements. */
export function createChannelSync({ api, readChannels, ...options }: ChannelSyncOptions) {
  return createSync({
    send: async () => api.putDiscordChannels(toDiscordChannels(await readChannels())),
    ...options,
  });
}
