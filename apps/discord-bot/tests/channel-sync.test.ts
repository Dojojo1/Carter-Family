import { describe, expect, it, vi } from 'vitest';

import { createApiClient } from '../src/services/api-client.js';
import { createChannelSync, toDiscordChannels } from '../src/services/channel-sync.js';

describe('Discord channels sent to the website', () => {
  it('keeps text channels only, names trimmed', () => {
    const channels = toDiscordChannels([
      { id: '900000000000000001', name: ' 📦・entrepot-drogue-01 ', isText: true },
      { id: '900000000000000002', name: 'Vocal', isText: false },
      { id: '900000000000000003', name: 'general', isText: true },
    ]);
    expect(channels).toEqual([
      { id: '900000000000000001', name: '📦・entrepot-drogue-01' },
      { id: '900000000000000003', name: 'general' },
    ]);
  });

  it('sends the list with the service key, as a PUT', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () =>
        new Response(
          JSON.stringify({
            status: 'ok',
            warehouses: 1,
            warehouseChannels: [{ id: '900000000000000001' }],
          }),
        ),
    );
    const api = createApiClient({
      baseUrl: 'http://localhost:3000',
      fetch,
      serviceCredential: 'k'.repeat(32),
    });
    const onSynced = vi.fn();
    const sync = createChannelSync({
      api,
      readChannels: async () => [
        { id: '900000000000000001', name: 'entrepot-drogue-01', isText: true },
      ],
      onSynced,
      onError: () => undefined,
    });
    await sync.syncNow();
    expect(onSynced).toHaveBeenCalledWith({
      status: 'ok',
      warehouses: 1,
      warehouseChannels: [{ id: '900000000000000001' }],
    });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://localhost:3000/api/bot/channels');
    expect(init?.method).toBe('PUT');
    expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${'k'.repeat(32)}`);
  });
});
