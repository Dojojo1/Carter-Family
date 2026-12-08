import type { HealthResponse, ReadinessResponse } from '@carter-family/contracts';
import {
  apiErrorResponseSchema,
  healthResponseSchema,
  readinessResponseSchema,
} from '@carter-family/contracts';

export type ApiClientErrorCode =
  'INVALID_RESPONSE' | 'REQUEST_FAILED' | 'REQUEST_TIMEOUT' | 'REQUEST_ABORTED';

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

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
}

export interface ApiClient {
  getHealth(signal?: AbortSignal): Promise<HealthResponse>;
  getReadiness(signal?: AbortSignal): Promise<ReadinessResponse>;
}

/** Transport technique : aucune mutation ni politique de retry implicite. */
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

  async function get(path: string, signal?: AbortSignal): Promise<unknown> {
    if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
    const timeout = AbortSignal.timeout(timeoutMs);
    const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const response = await fetchRequest(new URL(path, baseUrl), {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: combinedSignal,
        redirect: 'error',
      });
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        // Vérifier le contrat sans laisser un message serveur arbitraire traverser la frontière.
        if (!apiErrorResponseSchema.safeParse(body).success) {
          throw new ApiClientError('INVALID_RESPONSE', response.status);
        }
        throw new ApiClientError('REQUEST_FAILED', response.status);
      }
      return body;
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      if (signal?.aborted) throw new ApiClientError('REQUEST_ABORTED');
      if (timeout.aborted) throw new ApiClientError('REQUEST_TIMEOUT');
      throw new ApiClientError('REQUEST_FAILED');
    }
  }

  return {
    async getHealth(signal) {
      const result = healthResponseSchema.safeParse(await get('/api/health', signal));
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
    async getReadiness(signal) {
      const result = readinessResponseSchema.safeParse(await get('/api/ready', signal));
      if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
      return result.data;
    },
  };
}
