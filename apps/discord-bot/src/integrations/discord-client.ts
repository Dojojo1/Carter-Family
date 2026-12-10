import { Client, GatewayIntentBits } from 'discord.js';

import type { GuildChannelLike } from '../services/channel-sync.js';
import type { MessageLike } from '../services/registre.js';
import type { GuildRoleLike } from '../services/role-sync.js';

/**
 * `Guilds` pour les rôles ; `GuildMessages` et `MessageContent` (privilégié, à activer sur le
 * portail Discord) pour lire les embeds des salons registre.
 */
export function createDiscordClient() {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });
}

/** Rôles actuels du serveur. */
export async function readGuildRoles(client: Client, guildId: string): Promise<GuildRoleLike[]> {
  const roles = await (await client.guilds.fetch(guildId)).roles.fetch();
  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    color: role.colors.primaryColor,
    position: role.position,
    managed: role.managed,
  }));
}

/** Salons du serveur que le bot peut voir. */
export async function readGuildChannels(
  client: Client,
  guildId: string,
): Promise<GuildChannelLike[]> {
  const channels = await (await client.guilds.fetch(guildId)).channels.fetch();
  return [...channels.values()].flatMap((channel) =>
    channel ? [{ id: channel.id, name: channel.name, isText: channel.isTextBased() }] : [],
  );
}

/** Une page de messages d'un salon texte du serveur, postés après `after`. */
export async function readMessagesAfter(
  client: Client,
  guildId: string,
  channelId: string,
  after: string,
  limit: number,
): Promise<MessageLike[]> {
  const channel = await client.channels.fetch(channelId);
  if (!channel || channel.isDMBased() || channel.guildId !== guildId || !channel.isTextBased())
    return [];
  const messages = await channel.messages.fetch({ limit, after });
  return [...messages.values()].map((message) => ({
    id: message.id,
    channelId: message.channelId,
    channelName: channel.name,
    createdAt: message.createdAt,
    embeds: message.embeds,
  }));
}
