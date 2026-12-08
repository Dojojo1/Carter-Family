import { createApiClient } from './api-client.js';

import type { BotEnvironment } from '../config/environment.js';

/** Point unique de communication du bot vers API, jamais vers la base. */
export function createBotApiClient(environment: BotEnvironment) {
  return createApiClient({
    baseUrl: environment.API_BASE_URL,
    timeoutMs: environment.API_TIMEOUT_MS,
    serviceCredential: environment.API_SERVICE_CREDENTIAL,
  });
}
