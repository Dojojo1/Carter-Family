import { Client, GatewayIntentBits } from 'discord.js';

import type { DiscordMember } from '@carter-family/contracts';

import type { OutgoingMessage } from '../services/agenda.js';
import type { GuildChannelLike } from '../services/channel-sync.js';
import type { MessageLike } from '../services/registre.js';
import type { GuildRoleLike } from '../services/role-sync.js';

/**
 * `Guilds` pour les rôles ; `GuildMessages` et `MessageContent` (privilégié, à activer sur le
 * portail Discord) pour lire les embeds des salons registre ; `GuildMembers` (privilégié, « Server
 * Members Intent ») pour suivre les rôles des membres (ADR 0019).
 */
export function createDiscordClient() {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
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

/** Membres humains du serveur et leurs rôles (sans `@everyone`). */
export async function readGuildMembers(client: Client, guildId: string): Promise<DiscordMember[]> {
  const members = await (await client.guilds.fetch(guildId)).members.fetch();
  return [...members.values()]
    .filter((member) => !member.user.bot)
    .map((member) => ({
      userId: member.id,
      roles: member.roles.cache.filter((role) => role.id !== guildId).map((role) => role.id),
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

/** Poste un message dans un salon texte du serveur (agenda, ADR 0022). */
export async function sendToGuildChannel(
  client: Client,
  guildId: string,
  channelId: string,
  message: OutgoingMessage,
): Promise<void> {
  const channel = await client.channels.fetch(channelId);
  if (!channel || channel.isDMBased() || channel.guildId !== guildId || !channel.isSendable())
    throw new Error('AGENDA_CHANNEL_UNAVAILABLE');
  await channel.send(message);
}

/** Envoie un message privé à un membre (rappel d'un événement perso). */
export async function sendToMember(
  client: Client,
  userId: string,
  message: OutgoingMessage,
): Promise<void> {
  await (await client.users.fetch(userId)).send(message);
}
