import type { BotNotice, BotPostedNoticesRequest, DiscordMessage } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';

/** Ligne de boutons, au format brut de Discord (type 1 : ligne, type 2 : bouton, style 1 : bleu). */
export interface ButtonRow {
  type: 1;
  components: { type: 2; style: 1 | 2 | 3 | 4; custom_id: string; label: string }[];
}

type Embed = NonNullable<BotNotice['embed']>;

/** Fichier joint (carte d'arrivée ou de départ). */
export interface OutgoingFile {
  attachment: Buffer;
  name: string;
}

/**
 * Message Discord, sans dépendre de discord.js : texte, encadrés, boutons, images jointes et
 * mentions permises.
 */
export interface OutgoingMessage {
  content?: string;
  /** Numéro de l'ordre du site : Discord ne publie qu'une fois un même numéro (ADR 0036). */
  nonce?: string;
  enforceNonce?: boolean;
  embeds: (Embed & { fields?: { name: string; value: string }[] })[];
  components?: ButtonRow[];
  files?: OutgoingFile[];
  allowedMentions: { roles: string[]; users: string[] };
}

/** Image envoyée par le site (base64) → fichier joint au message. */
export function attachedFile(image: { name: string; data: string }): OutgoingFile {
  return { attachment: Buffer.from(image.data, 'base64'), name: image.name };
}

/**
 * Message posté : l'encadré écrit par le site, et les mentions demandées au-dessus (rôle, membre).
 * Seuls ceux-là peuvent être prévenus : un `@everyone` écrit dans un modèle ne prévient personne.
 */
export function formatNotice(notice: BotNotice): OutgoingMessage {
  const role = notice.mentionRoleId;
  const user = notice.mentionUserId;
  const mentions = [role && `<@&${role}>`, user && `<@${user}>`].filter(Boolean).join(' ');
  const content = [mentions, notice.content].filter(Boolean).join('\n');
  return {
    ...(content ? { content } : {}),
    embeds: notice.embed ? [notice.embed] : [],
    ...(notice.image ? { files: [attachedFile(notice.image)] } : {}),
    // Bouton « Candidater » sous le message de recrutement (ADR 0035).
    ...(notice.button
      ? {
          components: [
            {
              type: 1 as const,
              components: [
                {
                  type: 2 as const,
                  style: notice.button.style,
                  custom_id: notice.button.id,
                  label: notice.button.label,
                },
              ],
            },
          ],
        }
      : {}),
    allowedMentions: { roles: role ? [role] : [], users: user ? [user] : [] },
  };
}

interface NoticePollerOptions {
  api: Pick<ApiClient, 'claimBotNotices' | 'reportPostedNotices'>;
  sendToChannel: (channelId: string, message: OutgoingMessage) => Promise<DiscordMessage>;
  sendToUser: (userId: string, message: OutgoingMessage) => Promise<DiscordMessage>;
  /** Salon perso du membre dans la catégorie, sinon message privé. */
  sendToPersonal: (
    userId: string,
    categoryId: string | undefined,
    message: OutgoingMessage,
  ) => Promise<DiscordMessage>;
  /** Efface un message déjà posté (événement supprimé sur le site, ADR 0028). */
  deleteMessage: (message: DiscordMessage) => Promise<void>;
  onPosted: (count: number) => void;
  /** Le site demande de relire tous les registres des coffres (ADR 0039). */
  onRereadRegistres?: () => void;
  onError: (error: unknown) => void;
  intervalMs?: number;
}

/**
 * Demande au site, chaque minute, les messages à poster (agenda, bilan, avertissements) et les poste
 * là où le site l'indique : salon du serveur, message privé ou salon perso (ADR 0022 à 0024). Il lui
 * rend les messages postés sous un repère et efface ceux qu'il demande d'effacer (ADR 0028).
 */
export function createNoticePoller({
  api,
  sendToChannel,
  sendToUser,
  sendToPersonal,
  deleteMessage,
  onPosted,
  onRereadRegistres,
  onError,
  intervalMs = 60_000,
}: NoticePollerOptions) {
  const deliver = (notice: BotNotice, message: OutgoingMessage) => {
    const { to } = notice;
    if (to.type === 'channel') return sendToChannel(to.id, message);
    if (to.type === 'user') return sendToUser(to.id, message);
    return sendToPersonal(to.id, to.categoryId, message);
  };

  let running = false;

  async function pollNow() {
    if (running) return;
    running = true;
    try {
      const { notices, deletions, rereadRegistres } = await api.claimBotNotices();
      if (rereadRegistres) onRereadRegistres?.();
      let posted = 0;
      const tracked: BotPostedNoticesRequest['posted'] = [];
      for (const notice of notices) {
        // Un message refusé (salon supprimé, messages privés fermés) n'arrête pas les suivants.
        try {
          const message = await deliver(notice, formatNotice(notice));
          posted += 1;
          if (notice.ref) tracked.push({ ref: notice.ref, ...message });
        } catch (error) {
          onError(error);
        }
      }
      if (posted > 0) onPosted(posted);
      if (tracked.length > 0) await api.reportPostedNotices(tracked).catch(onError);
      for (const message of deletions) await deleteMessage(message).catch(onError);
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
