import { describe, expect, it, vi } from 'vitest';

import { ApiClientError, createApiClient } from '../src/services/api-client.js';

const healthy = { status: 'ok', service: 'website' };

function fakeFetch(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe('technical API client', () => {
  it('validates health and calls only the health URL', async () => {
    const fetch = fakeFetch(healthy);
    const client = createApiClient({ baseUrl: 'http://localhost:3000', fetch });
    await expect(client.getHealth()).resolves.toEqual(healthy);
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(vi.mocked(fetch).mock.calls[0]?.[0])).toBe('http://localhost:3000/api/health');
  });

  it('rejects an invalid successful response', async () => {
    const client = createApiClient({
      baseUrl: 'http://localhost:3000',
      fetch: fakeFetch({ ok: true }),
    });
    await expect(client.getHealth()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('does not expose server-provided secrets or retry errors', async () => {
    const fetch = fakeFetch(
      { error: { code: 'FAILED', message: 'token=private', requestId: 'id' } },
      500,
    );
    const client = createApiClient({ baseUrl: 'http://localhost:3000', fetch });
    await expect(client.getHealth()).rejects.toMatchObject({
      code: 'REQUEST_FAILED',
      status: 500,
      message: 'REQUEST_FAILED',
    });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('classifies timeout and does not expose network text', async () => {
    const fetch: typeof globalThis.fetch = vi.fn(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('secret-url')), {
            once: true,
          });
        }),
    );
    const client = createApiClient({ baseUrl: 'http://localhost:3000', timeoutMs: 5, fetch });
    await expect(client.getHealth()).rejects.toMatchObject({ code: 'REQUEST_TIMEOUT' });
  });

  it('honors caller cancellation', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetch: typeof globalThis.fetch = vi.fn(async () => {
      throw new Error('secret-url');
    });
    const client = createApiClient({ baseUrl: 'http://localhost:3000', fetch });
    await expect(client.getHealth(controller.signal)).rejects.toMatchObject({
      code: 'REQUEST_ABORTED',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects embedded credentials and non-origin URLs', () => {
    expect(() => createApiClient({ baseUrl: 'http://secret:token@localhost:3000' })).toThrow();
    expect(() => createApiClient({ baseUrl: 'http://localhost:3000/api/v1' })).toThrow();
    expect(() => createApiClient({ baseUrl: 'ftp://localhost' })).toThrow();
    expect(() => createApiClient({ baseUrl: 'http://localhost', timeoutMs: 0 })).toThrow();
  });

  it('has a stable public error shape', () => {
    const error = new ApiClientError('REQUEST_FAILED', 503);
    expect(error.name).toBe('ApiClientError');
    expect(error.message).toBe('REQUEST_FAILED');
  });
});
