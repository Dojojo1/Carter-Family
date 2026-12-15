import type { AgendaNotice } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';

/** Message Discord, sans dépendre de discord.js : texte, un embed et les mentions permises. */
export interface OutgoingMessage {
  content?: string;
  embeds: { title: string; description: string; color: number }[];
  allowedMentions: { roles: string[] };
}

/**
 * Message posté : l'encadré écrit par le site (modèles de Réglages), et la mention du rôle famille
 * au-dessus pour un événement famille. Seul ce rôle peut être mentionné.
 */
export function formatNotice(notice: AgendaNotice, roleId?: string): OutgoingMessage {
  const mention = notice.scope === 'FAMILY' && roleId;
  return {
    ...(mention ? { content: `<@&${roleId}>` } : {}),
    embeds: [notice.embed],
    allowedMentions: { roles: mention ? [roleId] : [] },
  };
}

interface AgendaPollerOptions {
  api: Pick<ApiClient, 'claimAgendaNotices'>;
  sendToChannel: (channelId: string, message: OutgoingMessage) => Promise<void>;
  sendToUser: (userId: string, message: OutgoingMessage) => Promise<void>;
  onPosted: (count: number) => void;
  onError: (error: unknown) => void;
  intervalMs?: number;
}

/**
 * Demande au site, chaque minute, les annonces et rappels d'agenda dus et les poste (ADR 0022) :
 * famille dans le salon de l'agenda, perso en message privé au créateur.
 */
export function createAgendaPoller({
  api,
  sendToChannel,
  sendToUser,
  onPosted,
  onError,
  intervalMs = 60_000,
}: AgendaPollerOptions) {
  let running = false;

  async function pollNow() {
    if (running) return;
    running = true;
    try {
      const { channelId, roleId, notices } = await api.claimAgendaNotices();
      let posted = 0;
      for (const notice of notices) {
        const family = notice.scope === 'FAMILY';
        const to = family ? channelId : notice.ownerDiscordUserId;
        if (!to) continue;
        const send = family ? sendToChannel : sendToUser;
        // Un message refusé (salon supprimé, messages privés fermés) n'arrête pas les suivants.
        try {
          await send(to, formatNotice(notice, roleId));
          posted += 1;
        } catch (error) {
          onError(error);
        }
      }
      if (posted > 0) onPosted(posted);
    } catch (error) {
      onError(error);
    } finally {
      running = false;
    }
  }

  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    pollNow,
    /** À lancer une fois connecté à Discord. */
    start() {
      clearInterval(timer);
      timer = setInterval(() => void pollNow(), intervalMs);
      timer.unref();
      void pollNow();
    },
    stop: () => clearInterval(timer),
  };
}
