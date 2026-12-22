import { Client, DiscordAPIError, GatewayIntentBits, type Message } from 'discord.js';

import type { DiscordMember, DiscordMessage } from '@carter-family/contracts';

import type { OutgoingMessage } from '../services/notices.js';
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

/** Poste un message dans un salon texte du serveur (agenda, bilan). */
export async function sendToGuildChannel(
  client: Client,
  guildId: string,
  channelId: string,
  message: OutgoingMessage,
): Promise<DiscordMessage> {
  const channel = await client.channels.fetch(channelId);
  if (!channel || channel.isDMBased() || channel.guildId !== guildId || !channel.isSendable())
    throw new Error('NOTICE_CHANNEL_UNAVAILABLE');
  return posted(await channel.send(message));
}

const posted = (message: Message): DiscordMessage => ({
  channelId: message.channelId,
  messageId: message.id,
});

/** Envoie un message privé à un membre (rappel d'un événement perso). */
export async function sendToMember(
  client: Client,
  userId: string,
  message: OutgoingMessage,
): Promise<DiscordMessage> {
  return posted(await (await client.users.fetch(userId)).send(message));
}

/**
 * Salon perso d'un membre (ADR 0024) : le salon texte de la catégorie où il a ses propres
 * permissions. Sans catégorie ou sans salon trouvé : message privé.
 */
export async function sendToPersonalChannel(
  client: Client,
  guildId: string,
  userId: string,
  categoryId: string | undefined,
  message: OutgoingMessage,
): Promise<DiscordMessage> {
  if (categoryId) {
    const channels = await (await client.guilds.fetch(guildId)).channels.fetch();
    const own = [...channels.values()].find(
      (channel) =>
        channel?.parentId === categoryId &&
        channel.isSendable() &&
        'permissionOverwrites' in channel &&
        channel.permissionOverwrites.cache.has(userId),
    );
    if (own?.isSendable()) return posted(await own.send(message));
  }
  return sendToMember(client, userId, message);
}

// Message ou salon déjà disparu : il n'y a plus rien à effacer.
const ALREADY_GONE = new Set([10003, 10008]);

/** Efface un message posté par le bot (événement supprimé, ADR 0028). */
export async function deleteBotMessage(
  client: Client,
  { channelId, messageId }: DiscordMessage,
): Promise<void> {
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel?.isTextBased()) await channel.messages.delete(messageId);
  } catch (error) {
    if (error instanceof DiscordAPIError && ALREADY_GONE.has(Number(error.code))) return;
    throw error;
  }
}
