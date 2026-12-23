import { Events, type Client, type GuildMember, type PartialGuildMember } from 'discord.js';

import type { GreetingResponse } from '@carter-family/contracts';

import type { ApiClient } from '../services/api-client.js';
import type { OutgoingMessage } from '../services/notices.js';

/** Message d'arrivée ou de départ écrit par le site : seule la personne arrivée est prévenue. */
export function greetingMessage(
  message: NonNullable<GreetingResponse['message']>,
): OutgoingMessage {
  const user = message.mentionUserId;
  return {
    ...(user ? { content: `<@${user}>` } : {}),
    embeds: [message.embed],
    allowedMentions: { roles: [], users: user ? [user] : [] },
  };
}

/**
 * Messages d'arrivée et de départ (ADR 0035) : le site choisit le salon et écrit le texte d'après
 * Réglages ; sans salon réglé, rien n'est posté.
 */
export function registerGreetingEvents(
  client: Client,
  guildId: string,
  api: Pick<ApiClient, 'getGreeting'>,
  send: (channelId: string, message: OutgoingMessage) => Promise<unknown>,
  onError: (error: unknown) => void,
) {
  const greet = async (kind: 'join' | 'leave', member: GuildMember | PartialGuildMember) => {
    if (member.guild.id !== guildId || member.user.bot) return;
    const { message } = await api.getGreeting({
      kind,
      userId: member.id,
      userName: (member.user.globalName ?? member.user.username).slice(0, 100),
    });
    if (message) await send(message.channelId, greetingMessage(message));
  };
  client.on(Events.GuildMemberAdd, (member) => void greet('join', member).catch(onError));
  client.on(Events.GuildMemberRemove, (member) => void greet('leave', member).catch(onError));
}
