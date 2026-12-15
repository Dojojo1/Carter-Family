import type { BotNotice } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';

/** Message Discord, sans dépendre de discord.js : texte, un embed et les mentions permises. */
export interface OutgoingMessage {
  content?: string;
  embeds: BotNotice['embed'][];
  allowedMentions: { roles: string[] };
}

/**
 * Message posté : l'encadré écrit par le site, et la mention du rôle demandé au-dessus. Seul ce rôle
 * peut être prévenu : un `@everyone` écrit dans un modèle ne prévient personne.
 */
export function formatNotice(notice: BotNotice): OutgoingMessage {
  const role = notice.mentionRoleId;
  return {
    ...(role ? { content: `<@&${role}>` } : {}),
    embeds: [notice.embed],
    allowedMentions: { roles: role ? [role] : [] },
  };
}

interface NoticePollerOptions {
  api: Pick<ApiClient, 'claimBotNotices'>;
  sendToChannel: (channelId: string, message: OutgoingMessage) => Promise<void>;
  sendToUser: (userId: string, message: OutgoingMessage) => Promise<void>;
  onPosted: (count: number) => void;
  onError: (error: unknown) => void;
  intervalMs?: number;
}

/**
 * Demande au site, chaque minute, les messages à poster (agenda, bilan du dimanche) et les poste là
 * où le site l'indique : salon du serveur ou message privé (ADR 0022, 0023).
 */
export function createNoticePoller({
  api,
  sendToChannel,
  sendToUser,
  onPosted,
  onError,
  intervalMs = 60_000,
}: NoticePollerOptions) {
  let running = false;

  async function pollNow() {
    if (running) return;
    running = true;
    try {
      const { notices } = await api.claimBotNotices();
      let posted = 0;
      for (const notice of notices) {
        const send = notice.to.type === 'channel' ? sendToChannel : sendToUser;
        // Un message refusé (salon supprimé, messages privés fermés) n'arrête pas les suivants.
        try {
          await send(notice.to.id, formatNotice(notice));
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
