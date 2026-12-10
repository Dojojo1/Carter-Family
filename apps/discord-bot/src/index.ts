import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { createLogger } from './utils/logger.js';

import { readBotEnvironment } from './config/environment.js';
import { createDiscordClient } from './integrations/discord-client.js';
import { registerChannelEvents } from './events/channels.js';
import { registerRegistreEvents } from './events/registre.js';
import { registerRoleEvents } from './events/roles.js';
import { createBotApiClient } from './services/api.js';
import { ApiClientError } from './services/api-client.js';
import { createChannelSync } from './services/channel-sync.js';
import { createRegistreHistory, HISTORY_PAGE_SIZE } from './services/registre-history.js';
import { createRoleSync } from './services/role-sync.js';

if (existsSync('.env')) loadEnvFile('.env');

const logger = createLogger('info').child({ service: 'discord-bot' });

try {
  const environment = readBotEnvironment();
  const client = createDiscordClient();
  const api = createBotApiClient(environment);

  // Le transport est prêt mais aucun appel réseau n'est fait au démarrage.
  // Une sonde explicite n'est permise que vers loopback pendant la phase 02.
  if (process.argv.includes('--check-api')) {
    const hostname = new URL(environment.API_BASE_URL).hostname;
    if (!['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
      throw new Error('Technical API probe requires a loopback host.');
    }
    const health = await api.getHealth();
    logger.info({ status: health.status }, 'API technical probe completed.');
  }

  const { DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guildId } = environment;
  let roleSync: ReturnType<typeof createRoleSync> | undefined;
  let channelSync: ReturnType<typeof createChannelSync> | undefined;
  if (token && guildId) {
    // Rôles du serveur → grades du site (ADR 0006). Le bot ne parle qu'à l'API, jamais à la base.
    roleSync = createRoleSync({
      api,
      guildId,
      readRoles: async () => {
        const guild = await client.guilds.fetch(guildId);
        const roles = await guild.roles.fetch();
        return roles.map((role) => ({
          id: role.id,
          name: role.name,
          color: role.colors.primaryColor,
          position: role.position,
          managed: role.managed,
        }));
      },
      onSynced: (count) => logger.info({ roles: count }, 'Discord roles sent to the website.'),
      onError: (error) =>
        logger.warn(
          { code: error instanceof ApiClientError ? error.code : 'ROLE_SYNC_FAILED' },
          'Discord roles could not be sent to the website.',
        ),
    });
    registerRoleEvents(client, guildId, roleSync);
    // Site en panne passagère : les lignes de registre attendent son retour, dans l'ordre.
    const retry = {
      onWaiting: (error: unknown) =>
        logger.warn(
          { code: error instanceof ApiClientError ? error.code : 'REQUEST_FAILED' },
          'Website unavailable: warehouse log lines wait for it.',
        ),
    };
    // Registres postés pendant que le bot était éteint : lus après le dernier message enregistré.
    const history = createRegistreHistory({
      api,
      readPage: async (channelId, after) => {
        const channel = await client.channels.fetch(channelId);
        if (!channel || channel.isDMBased() || channel.guildId !== guildId) return [];
        if (!channel.isTextBased()) return [];
        const messages = await channel.messages.fetch({ limit: HISTORY_PAGE_SIZE, after });
        return [...messages.values()].map((message) => ({
          id: message.id,
          channelId: message.channelId,
          channelName: channel.name,
          createdAt: message.createdAt,
          embeds: message.embeds,
        }));
      },
      onRead: (_channelId, summary) => logger.info(summary, 'Warehouse logs caught up.'),
      onError: (error) =>
        logger.warn(
          { code: error instanceof ApiClientError ? error.code : 'HISTORY_READ_FAILED' },
          'A warehouse history could not be read.',
        ),
      retry,
    });
    // Salons « entrepot » → coffres du site, créés et renommés tout seuls (ADR 0014).
    channelSync = createChannelSync({
      api,
      readChannels: async () => {
        const guild = await client.guilds.fetch(guildId);
        const channels = await guild.channels.fetch();
        return [...channels.values()].flatMap((channel) =>
          channel ? [{ id: channel.id, name: channel.name, isText: channel.isTextBased() }] : [],
        );
      },
      onSynced: ({ warehouses, warehouseChannels }) => {
        logger.info({ warehouses }, 'Discord channels sent to the website.');
        void history.read(warehouseChannels);
      },
      onError: (error) =>
        logger.warn(
          { code: error instanceof ApiClientError ? error.code : 'CHANNEL_SYNC_FAILED' },
          'Discord channels could not be sent to the website.',
        ),
    });
    registerChannelEvents(client, guildId, channelSync);
    registerRegistreEvents(
      client,
      guildId,
      api,
      (error) =>
        logger.warn(
          { code: error instanceof ApiClientError ? error.code : 'REGISTRE_FORWARD_FAILED' },
          'A warehouse log line could not be sent to the website.',
        ),
      retry,
    );
    await client.login(token);
    logger.info({ mode: 'online' }, 'Discord bot connected.');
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
    roleSync?.stop();
    channelSync?.stop();
    void client.destroy();
    logger.info('Discord bot stopped.');
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  logger.error({ code: 'BOT_STARTUP_FAILED' }, 'Discord bot startup failed.');
  process.exitCode = 1;
}
