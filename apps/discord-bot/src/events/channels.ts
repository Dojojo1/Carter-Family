import { Events, type Client } from 'discord.js';

import type { createChannelSync } from '../services/channel-sync.js';

/** Envoie les salons à la connexion, puis à chaque salon créé, renommé ou supprimé (ADR 0014). */
export function registerChannelEvents(
  client: Client,
  guildId: string,
  sync: ReturnType<typeof createChannelSync>,
) {
  client.once(Events.ClientReady, () => void sync.syncNow());
  const onChange = (channel: { isDMBased(): boolean } & object) => {
    if (!channel.isDMBased() && 'guildId' in channel && channel.guildId === guildId)
      sync.schedule();
  };
  client.on(Events.ChannelCreate, onChange);
  client.on(Events.ChannelUpdate, (_before, after) => onChange(after));
  client.on(Events.ChannelDelete, onChange);
}
