import { Events, type Client } from 'discord.js';

import type { ApiClient } from '../services/api-client.js';
import { forwardRegistreMessage } from '../services/registre.js';

/** Lit en silence les messages des registres d'entrepôt (webhooks) et les transmet au site. */
export function registerRegistreEvents(
  client: Client,
  guildId: string,
  api: Pick<ApiClient, 'postRegistreMovement'>,
  onError: (error: unknown) => void,
) {
  client.on(Events.MessageCreate, (message) => {
    if (message.guildId !== guildId || message.embeds.length === 0) return;
    const channelName = 'name' in message.channel ? message.channel.name : null;
    forwardRegistreMessage(
      {
        id: message.id,
        channelId: message.channelId,
        channelName,
        createdAt: message.createdAt,
        embeds: message.embeds,
      },
      api,
    ).catch(onError);
  });
}
