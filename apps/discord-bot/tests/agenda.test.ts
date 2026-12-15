import type { AgendaNotice } from '@carter-family/contracts';
import { describe, expect, it, vi } from 'vitest';

import { createAgendaPoller, formatNotice } from '../src/services/agenda.js';
import { createApiClient } from '../src/services/api-client.js';

const ROLE = '900000000000000010';
const CHANNEL = '900000000000000020';
const USER = '900000000000000030';
const notice = (over: Partial<AgendaNotice> = {}): AgendaNotice => ({
  kind: 'announce',
  scope: 'FAMILY',
  title: 'Réunion',
  description: 'Au QG.',
  startsAt: '2026-12-16T20:00:00.000Z',
  repeatWeekly: false,
  ...over,
});

describe('agenda notices posted on Discord', () => {
  it('announces a family event with the role mentioned and a Discord timestamp', () => {
    const message = formatNotice(notice(), ROLE);
    expect(message.content).toBe(`<@&${ROLE}>`);
    expect(message.allowedMentions.roles).toEqual([ROLE]);
    expect(message.embeds[0]?.title).toBe('📅 Nouvel événement : Réunion');
    expect(message.embeds[0]?.description).toContain('<t:1797451200:F>');
    expect(message.embeds[0]?.description).toContain('Au QG.');
  });

  it('a personal reminder mentions nobody', () => {
    const message = formatNotice(notice({ kind: 'reminder', scope: 'PERSONAL' }), ROLE);
    expect(message.content).toBeUndefined();
    expect(message.allowedMentions.roles).toEqual([]);
    expect(message.embeds[0]?.title).toBe('⏰ Rappel : Réunion');
  });

  it('posts family notices in the channel and personal ones in private', async () => {
    const sendToChannel = vi.fn(async () => {});
    const sendToUser = vi.fn(async () => {});
    const onPosted = vi.fn();
    const poller = createAgendaPoller({
      api: {
        claimAgendaNotices: async () => ({
          channelId: CHANNEL,
          roleId: ROLE,
          notices: [
            notice(),
            notice({ kind: 'reminder', scope: 'PERSONAL', ownerDiscordUserId: USER }),
            notice({ kind: 'reminder', scope: 'PERSONAL' }),
          ],
        }),
      },
      sendToChannel,
      sendToUser,
      onPosted,
      onError: vi.fn(),
    });
    await poller.pollNow();
    expect(sendToChannel).toHaveBeenCalledWith(CHANNEL, expect.anything());
    expect(sendToUser).toHaveBeenCalledWith(USER, expect.anything());
    expect(onPosted).toHaveBeenCalledWith(2);
  });

  it('one refused message does not stop the others', async () => {
    const onError = vi.fn();
    const sendToChannel = vi
      .fn<(id: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('closed'))
      .mockResolvedValue();
    const onPosted = vi.fn();
    const poller = createAgendaPoller({
      api: {
        claimAgendaNotices: async () => ({ channelId: CHANNEL, notices: [notice(), notice()] }),
      },
      sendToChannel,
      sendToUser: vi.fn(),
      onPosted,
      onError,
    });
    await poller.pollNow();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onPosted).toHaveBeenCalledWith(1);
  });

  it('asks the site with the service key and checks its answer', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(JSON.stringify({ channelId: CHANNEL, notices: [notice()] })),
    );
    const api = createApiClient({
      baseUrl: 'http://localhost:3000',
      fetch,
      serviceCredential: 'k'.repeat(32),
    });
    await expect(api.claimAgendaNotices()).resolves.toMatchObject({
      notices: [{ kind: 'announce' }],
    });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://localhost:3000/api/bot/agenda');
    expect(init?.method).toBe('POST');
  });
});
