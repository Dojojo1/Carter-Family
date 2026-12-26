import { Events, type Client, type GuildMember, type PartialGuildMember } from 'discord.js';

import type { GreetingRequest, GreetingResponse } from '@carter-family/contracts';

import type { ApiClient } from '../services/api-client.js';
import { attachedFile, type OutgoingMessage } from '../services/notices.js';

const AVATAR_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_AVATAR_BYTES = 1024 * 1024;

/** Message d'arrivée ou de départ écrit par le site : seule la personne arrivée est prévenue. */
export function greetingMessage(
  message: NonNullable<GreetingResponse['message']>,
): OutgoingMessage {
  const user = message.mentionUserId;
  return {
    ...(message.content ? { content: message.content } : {}),
    embeds: [],
    ...(message.image ? { files: [attachedFile(message.image)] } : {}),
    allowedMentions: { roles: [], users: user ? [user] : [] },
  };
}

/** Avatar Discord de la personne pour la carte ; sans lui, le site dessine son initiale. */
async function readAvatar(url: string): Promise<GreetingRequest['avatar']> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
    const mime = response.headers.get('content-type') ?? '';
    if (!response.ok || !AVATAR_TYPES.has(mime)) return undefined;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_AVATAR_BYTES) return undefined;
    return { mime: mime as 'image/png', data: bytes.toString('base64') };
  } catch {
    return undefined;
  }
}

/**
 * Messages d'arrivée et de départ (ADR 0035) : le site choisit le salon, écrit le texte d'après
 * Réglages et dessine la carte ; sans salon réglé, rien n'est posté.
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
    const avatar = await readAvatar(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
    const { message } = await api.getGreeting({
      kind,
      userId: member.id,
      userName: (member.user.globalName ?? member.user.username).slice(0, 100),
      userTag: member.user.username.slice(0, 100),
      memberCount: member.guild.memberCount,
      guildName: member.guild.name.slice(0, 100),
      ...(avatar ? { avatar } : {}),
    });
    if (message) await send(message.channelId, greetingMessage(message));
  };
  client.on(Events.GuildMemberAdd, (member) => void greet('join', member).catch(onError));
  client.on(Events.GuildMemberRemove, (member) => void greet('leave', member).catch(onError));
}
