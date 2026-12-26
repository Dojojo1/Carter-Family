import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import type { DiscordChannelsSyncResponse } from '@carter-family/contracts';

import { createLogger } from './utils/logger.js';

import { readBotEnvironment } from './config/environment.js';
import {
  createDiscordClient,
  deleteBotMessage,
  readGuildChannels,
  readGuildMembers,
  readGuildRoles,
  readMessagesAfter,
  sendToGuildChannel,
  sendToMember,
  sendToPersonalChannel,
} from './integrations/discord-client.js';
import { registerChannelEvents } from './events/channels.js';
import { registerGreetingEvents } from './events/greetings.js';
import { registerMemberEvents } from './events/members.js';
import { registerRecruitmentEvents } from './events/recruitment.js';
import { registerRegistreEvents } from './events/registre.js';
import { registerRoleEvents } from './events/roles.js';
import { registerRulesEvents } from './events/rules.js';
import { createActionServer } from './services/action-server.js';
import { createBotApiClient } from './services/api.js';
import { ApiClientError } from './services/api-client.js';
import { createChannelSync } from './services/channel-sync.js';
import { createMemberSync } from './services/member-sync.js';
import { createNoticePoller, formatNotice } from './services/notices.js';
import { createRegistreHistory, HISTORY_PAGE_SIZE } from './services/registre-history.js';
import { createRegistreQueue } from './services/registre.js';
import { createRoleSync } from './services/role-sync.js';
import type { Sync } from './services/sync.js';

if (existsSync('.env')) loadEnvFile('.env');

const logger = createLogger('info').child({ service: 'discord-bot' });

try {
  const environment = readBotEnvironment();
  const client = createDiscordClient();
  const api = createBotApiClient(environment);

  const { DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guildId } = environment;
  /** Journal d'un échec : code et statut HTTP de l'API s'il y en a, sinon `fallback` ; jamais le détail. */
  const warn = (fallback: string, message: string) => (error: unknown) =>
    logger.warn(
      error instanceof ApiClientError
        ? { code: error.code, status: error.status }
        : { code: fallback },
      message,
    );
  let syncs: Sync[] = [];
  let stopNotices = () => {};
  let closeDoor = () => {};
  if (token && guildId) {
    // Rôles du serveur → grades du site (ADR 0006). Le bot ne parle qu'à l'API, jamais à la base.
    const roleSync = createRoleSync({
      api,
      guildId,
      readRoles: () => readGuildRoles(client, guildId),
      onSynced: (roles) => logger.info({ roles }, 'Discord roles sent to the website.'),
      onError: warn('ROLE_SYNC_FAILED', 'Discord roles could not be sent to the website.'),
    });
    // Salons des coffres, tels que la dernière synchronisation les a donnés : relus sur demande.
    let registreChannels: DiscordChannelsSyncResponse['warehouseChannels'] = [];
    // Toutes les lignes de registre, en direct et rattrapées, passent par une seule file.
    const queue = createRegistreQueue(api, {
      onError: warn('REGISTRE_FORWARD_FAILED', 'A warehouse log line could not be sent.'),
      onWaiting: warn('REQUEST_FAILED', 'Website unavailable: warehouse log lines wait for it.'),
    });
    // Registres postés pendant que le bot était éteint : lus après le dernier message enregistré.
    const history = createRegistreHistory({
      queue,
      readPage: (channelId, after) =>
        readMessagesAfter(client, guildId, channelId, after, HISTORY_PAGE_SIZE),
      onRead: (_channelId, summary) => logger.info(summary, 'Warehouse logs caught up.'),
      onChecked: (channelId, messageId) => api.reportRegistreChecked(channelId, messageId),
      onError: warn('HISTORY_READ_FAILED', 'A warehouse history could not be read.'),
    });
    // Salons « entrepot » → coffres du site, créés et renommés tout seuls (ADR 0014).
    const channelSync = createChannelSync({
      api,
      readChannels: () => readGuildChannels(client, guildId),
      onSynced: ({ warehouses, warehouseChannels }) => {
        logger.info({ warehouses }, 'Discord channels sent to the website.');
        registreChannels = warehouseChannels;
        void history.read(warehouseChannels);
      },
      onError: warn('CHANNEL_SYNC_FAILED', 'Discord channels could not be sent to the website.'),
    });
    // Membres et rôles → grades et accès du site : qui perd le rôle est coupé (ADR 0019).
    const memberSync = createMemberSync({
      api,
      readMembers: () => readGuildMembers(client, guildId),
      onSynced: ({ linked, revoked }) =>
        logger.info({ linked, revoked }, 'Discord members sent to the website.'),
      onError: warn('MEMBER_SYNC_FAILED', 'Discord members could not be sent to the website.'),
    });
    syncs = [roleSync, channelSync, memberSync];
    registerRoleEvents(client, guildId, roleSync);
    registerMemberEvents(client, guildId, memberSync);
    registerChannelEvents(client, guildId, channelSync);
    registerRegistreEvents(client, guildId, queue);
    // Tickets de recrutement et messages d'arrivée et de départ (ADR 0035).
    registerRecruitmentEvents(
      client,
      guildId,
      api,
      warn('RECRUITMENT_FAILED', 'A recruitment ticket action failed.'),
    );
    // Bouton du règlement : donne le rôle choisi sur le site (ADR 0038).
    registerRulesEvents(
      client,
      guildId,
      api,
      warn('RULES_FAILED', 'A rules role could not be given.'),
    );
    registerGreetingEvents(
      client,
      guildId,
      api,
      (channelId, message) => sendToGuildChannel(client, guildId, channelId, message),
      warn('GREETING_FAILED', 'A welcome or goodbye message could not be posted.'),
    );
    // Messages écrits par le site (agenda, bilan, avertissements) : demandés chaque minute, postés ici.
    const notices = createNoticePoller({
      api,
      sendToChannel: (channelId, message) =>
        sendToGuildChannel(client, guildId, channelId, message),
      sendToUser: (userId, message) => sendToMember(client, userId, message),
      sendToPersonal: (userId, categoryId, message) =>
        sendToPersonalChannel(client, guildId, userId, categoryId, message),
      deleteMessage: (message) => deleteBotMessage(client, message),
      onPosted: (count) => logger.info({ count }, 'Notices posted.'),
      onRereadRegistres: () => {
        logger.info({ channels: registreChannels.length }, 'Rereading every warehouse log.');
        void history.rereadAll(registreChannels);
      },
      onError: warn('NOTICE_FAILED', 'A notice could not be posted.'),
    });
    stopNotices = notices.stop;
    await client.login(token);
    logger.info({ mode: 'online' }, 'Discord bot connected.');
    notices.start();
    // Porte privée pour les ordres du site, sur le réseau interne seulement (ADR 0036).
    if (environment.BOT_ACTION_CREDENTIAL) {
      const door = createActionServer({
        credential: environment.BOT_ACTION_CREDENTIAL,
        postNotice: (notice, nonce) => {
          if (notice.to.type !== 'channel') throw new Error('NOTICE_CHANNEL_UNAVAILABLE');
          return sendToGuildChannel(client, guildId, notice.to.id, {
            ...formatNotice(notice),
            nonce,
            enforceNonce: true,
          });
        },
        onError: warn('ACTION_FAILED', 'An action from the website failed.'),
      });
      const port = await door.listen(environment.BOT_ACTION_PORT);
      closeDoor = () => void door.close();
      logger.info({ port }, 'Private door open for the website.');
    }
  } else {
    logger.info({ mode: 'offline' }, 'Discord bot initialized without connection.');
  }

  // Le processus Docker/Node reste disponible.
  const heartbeat = setInterval(() => {
    logger.debug('Discord bot heartbeat.');
  }, 60_000);

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(heartbeat);
    for (const sync of syncs) sync.stop();
    stopNotices();
    closeDoor();
    void client.destroy();
    logger.info('Discord bot stopped.');
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  logger.error({ code: 'BOT_STARTUP_FAILED' }, 'Discord bot startup failed.');
  process.exitCode = 1;
}
