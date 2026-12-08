import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { createLogger } from '@carter-family/logger';

import { readBotEnvironment } from './config/environment.js';
import { createDiscordClient } from './integrations/discord-client.js';
import { createBotApiClient } from './services/api.js';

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

  logger.info({ mode: 'offline' }, 'Discord bot initialized without connection.');

  // Le processus Docker/Node reste disponible, sans connexion ni tâche métier.
  const heartbeat = setInterval(() => {
    logger.debug({ mode: 'offline' }, 'Discord bot remains offline.');
  }, 60_000);

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(heartbeat);
    client.destroy();
    logger.info('Discord bot stopped.');
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  logger.error({ code: 'BOT_STARTUP_FAILED' }, 'Discord bot startup failed.');
  process.exitCode = 1;
}
