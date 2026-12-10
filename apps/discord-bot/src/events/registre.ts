import { Events, type Client } from 'discord.js';

import type { RegistreQueue } from '../services/registre.js';

/** Lit en silence les messages des registres d'entrepôt (webhooks) et les passe dans la file. */
export function registerRegistreEvents(
  client: Client,
  guildId: string,
  queue: Pick<RegistreQueue, 'push'>,
) {
  client.on(Events.MessageCreate, (message) => {
    if (message.guildId !== guildId || message.embeds.length === 0) return;
    void queue.push({
      id: message.id,
      channelId: message.channelId,
      channelName: 'name' in message.channel ? message.channel.name : null,
      createdAt: message.createdAt,
      embeds: message.embeds,
    });
  });
}
