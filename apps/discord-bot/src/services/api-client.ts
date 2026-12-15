import type {
  AgendaNoticesResponse,
  DiscordChannel,
  DiscordChannelsSyncResponse,
  DiscordMember,
  DiscordMembersSyncResponse,
  DiscordRole,
  DiscordRolesSyncResponse,
  HealthResponse,
  ReadinessResponse,
  RegistreMovement,
  RegistreMovementResponse,
} from '@carter-family/contracts';
import {
  agendaNoticesResponseSchema,
  apiErrorResponseSchema,
  discordChannelsSyncResponseSchema,
  discordMembersSyncResponseSchema,
  discordRolesSyncResponseSchema,
  healthResponseSchema,
  readinessResponseSchema,
  registreMovementResponseSchema,
} from '@carter-family/contracts';

export type ApiClientErrorCode =
  | 'INVALID_RESPONSE'
  | 'REQUEST_FAILED'
  | 'REQUEST_TIMEOUT'
  | 'REQUEST_ABORTED'
  | 'MISSING_CREDENTIAL';

export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode;
  readonly status: number | undefined;

  constructor(code: ApiClientErrorCode, status?: number) {
    // Ne jamais propager URL, credentials, texte réseau ou corps de réponse.
    super(code);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Panne passagère du site (injoignable, trop lent, en redémarrage ou en erreur 5xx) : la même
 * requête peut réussir plus tard. Un refus (4xx) ne se répare pas en réessayant.
 */
export function isTemporaryApiError(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  if (error.code === 'REQUEST_TIMEOUT') return true;
  if (error.code !== 'REQUEST_FAILED' && error.code !== 'INVALID_RESPONSE') return false;
  return error.status === undefined || error.status >= 500;
}

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
  /** Clé partagée avec le site, exigée par les routes réservées au bot. */
  serviceCredential?: string | undefined;
}

export interface ApiClient {
  getHealth(signal?: AbortSignal): Promise<HealthResponse>;
  getReadiness(signal?: AbortSignal): Promise<ReadinessResponse>;
  /** Remplace la liste des rôles du serveur connue du site (ADR 0006). */
  putDiscordRoles(roles: DiscordRole[], signal?: AbortSignal): Promise<DiscordRolesSyncResponse>;
  /** Remplace la liste des salons texte connue du site ; il en tire les coffres (ADR 0014). */
  putDiscordChannels(
    channels: DiscordChannel[],
    signal?: AbortSignal,
  ): Promise<DiscordChannelsSyncResponse>;
  /** Envoie tous les membres du serveur et leurs rôles : grades et accès du site (ADR 0019). */
  putDiscordMembers(
    members: DiscordMember[],
    signal?: AbortSignal,
  ): Promise<DiscordMembersSyncResponse>;
  /** Transmet une ligne de registre d'entrepôt (ADR 0007). */
  postRegistreMovement(
    movement: RegistreMovement,
    signal?: AbortSignal,
  ): Promise<RegistreMovementResponse>;
  /** Annonces et rappels d'agenda à poster ; le site les marque comme remis (ADR 0022). */
  claimAgendaNotices(signal?: AbortSignal): Promise<AgendaNoticesResponse>;
}

/** Transport technique : aucune politique de retry implicite. */
export function createApiClient(options: ApiClientOptions): ApiClient {
  let baseUrl: URL;
  try {
    baseUrl = new URL(options.baseUrl);
  } catch {
    throw new Error('API base URL must be a valid HTTP(S) origin.');
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password) {
    throw new Error('API base URL must be HTTP(S), without embedded credentials.');
  }
  if (baseUrl.pathname !== '/' || baseUrl.search || baseUrl.hash) {
    throw new Error('API base URL must be an origin, without path, query or fragment.');
  }
  const timeoutMs = options.timeoutMs ?? 3_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
    throw new Error('API timeout must be between 1 and 30000 ms.');
  }
  const fetchRequest = options.fetch ?? globalThis.fetch;

  async function request(
    path: string,
    {
      signal,
      method = 'GET',
      body,
    }: { signal?: AbortSignal | undefined; method?: 'GET' | 'PUT' | 'POST'; body?: unknown },
  ): Promise<unknown> {
    if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
    const headers: Record<string, string> = { accept: 'application/json' };
    if (body !== undefined) {
      if (!options.serviceCredential) throw new ApiClientError('MISSING_CREDENTIAL');
      headers['content-type'] = 'application/json';
      headers.authorization = `Bearer ${options.serviceCredential}`;
    }
    const timeout = AbortSignal.timeout(timeoutMs);
    const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const response = await fetchRequest(new URL(path, baseUrl), {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: combinedSignal,
        redirect: 'error',
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        // Vérifier le contrat sans laisser un message serveur arbitraire traverser la frontière.
        if (!apiErrorResponseSchema.safeParse(payload).success) {
          throw new ApiClientError('INVALID_RESPONSE', response.status);
        }
        throw new ApiClientError('REQUEST_FAILED', response.status);
      }
      return payload;
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
      if (timeout.aborted) throw new ApiClientError('REQUEST_TIMEOUT');
      throw new ApiClientError('REQUEST_FAILED');
    }
  }

  return {
    async getHealth(signal) {
      const result = healthResponseSchema.safeParse(await request('/api/health', { signal }));
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async getReadiness(signal) {
      const result = readinessResponseSchema.safeParse(await request('/api/ready', { signal }));
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async putDiscordRoles(roles, signal) {
      const result = discordRolesSyncResponseSchema.safeParse(
        await request('/api/bot/roles', { signal, method: 'PUT', body: { roles } }),
      );
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async putDiscordChannels(channels, signal) {
      const result = discordChannelsSyncResponseSchema.safeParse(
        await request('/api/bot/channels', { signal, method: 'PUT', body: { channels } }),
      );
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async putDiscordMembers(members, signal) {
      const result = discordMembersSyncResponseSchema.safeParse(
        await request('/api/bot/members', { signal, method: 'PUT', body: { members } }),
      );
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async postRegistreMovement(movement, signal) {
      const result = registreMovementResponseSchema.safeParse(
        await request('/api/bot/movements', { signal, method: 'POST', body: movement }),
      );
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async claimAgendaNotices(signal) {
      const result = agendaNoticesResponseSchema.safeParse(
        await request('/api/bot/agenda', { signal, method: 'POST', body: {} }),
      );
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
  };
}
