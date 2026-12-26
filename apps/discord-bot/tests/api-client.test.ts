import { describe, expect, it, vi } from 'vitest';

import { ApiClientError, createApiClient } from '../src/services/api-client.js';

const noNotices = { notices: [], deletions: [], rereadRegistres: false };
const options = { baseUrl: 'http://localhost:3000', serviceCredential: 'test-credential' };

function fakeFetch(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe('technical API client', () => {
  it('validates the response and calls only the requested route', async () => {
    const fetch = fakeFetch(noNotices);
    const client = createApiClient({ ...options, fetch });
    await expect(client.claimBotNotices()).resolves.toEqual(noNotices);
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(vi.mocked(fetch).mock.calls[0]?.[0])).toBe(
      'http://localhost:3000/api/bot/notices',
    );
  });

  it('refuses to call the website without the service credential', async () => {
    const fetch = fakeFetch(noNotices);
    const client = createApiClient({ baseUrl: 'http://localhost:3000', fetch });
    await expect(client.claimBotNotices()).rejects.toMatchObject({ code: 'MISSING_CREDENTIAL' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects an invalid successful response', async () => {
    const client = createApiClient({ ...options, fetch: fakeFetch({ ok: true }) });
    await expect(client.claimBotNotices()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('does not expose server-provided secrets or retry errors', async () => {
    const fetch = fakeFetch(
      { error: { code: 'FAILED', message: 'token=private', requestId: 'id' } },
      500,
    );
    const client = createApiClient({ ...options, fetch });
    await expect(client.claimBotNotices()).rejects.toMatchObject({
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
    const client = createApiClient({ ...options, timeoutMs: 5, fetch });
    await expect(client.getRecruitmentForm()).rejects.toMatchObject({ code: 'REQUEST_TIMEOUT' });
  });

  it('honors caller cancellation', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetch: typeof globalThis.fetch = vi.fn(async () => {
      throw new Error('secret-url');
    });
    const client = createApiClient({ ...options, fetch });
    await expect(client.claimBotNotices(controller.signal)).rejects.toMatchObject({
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
