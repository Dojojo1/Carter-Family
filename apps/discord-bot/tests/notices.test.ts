import type { BotNotice } from '@carter-family/contracts';
import { describe, expect, it, vi } from 'vitest';

import { createApiClient } from '../src/services/api-client.js';
import { createNoticePoller, formatNotice } from '../src/services/notices.js';

const ROLE = '900000000000000010';
const CHANNEL = '900000000000000020';
const USER = '900000000000000030';
const CATEGORY = '900000000000000050';
const embed = { title: '📅 Nouvel événement : Réunion', description: 'Au QG.', color: 0xd8b46a };
const toChannel = (over: Partial<BotNotice> = {}): BotNotice => ({
  to: { type: 'channel', id: CHANNEL },
  embed,
  ...over,
});

describe('notices posted on Discord', () => {
  it('posts the embed written by the site, with the asked role mentioned', () => {
    const message = formatNotice(toChannel({ mentionRoleId: ROLE }));
    expect(message.content).toBe(`<@&${ROLE}>`);
    expect(message.allowedMentions).toEqual({ roles: [ROLE], users: [] });
    expect(message.embeds).toEqual([embed]);
  });

  it('mentions the warned member', () => {
    const message = formatNotice({
      to: { type: 'personal', id: USER },
      mentionUserId: USER,
      embed,
    });
    expect(message.content).toBe(`<@${USER}>`);
    expect(message.allowedMentions).toEqual({ roles: [], users: [USER] });
  });

  it('mentions nobody when no role is asked', () => {
    const message = formatNotice(toChannel());
    expect(message.content).toBeUndefined();
    expect(message.allowedMentions).toEqual({ roles: [], users: [] });
  });

  it('posts in the channel, in private or in the personal channel, where the site says', async () => {
    const sendToChannel = vi.fn(async () => {});
    const sendToUser = vi.fn(async () => {});
    const sendToPersonal = vi.fn(async () => {});
    const onPosted = vi.fn();
    const poller = createNoticePoller({
      api: {
        claimBotNotices: async () => ({
          notices: [
            toChannel(),
            { to: { type: 'user', id: USER }, embed },
            { to: { type: 'personal', id: USER, categoryId: CATEGORY }, embed },
          ],
        }),
      },
      sendToChannel,
      sendToUser,
      sendToPersonal,
      onPosted,
      onError: vi.fn(),
    });
    await poller.pollNow();
    expect(sendToChannel).toHaveBeenCalledWith(CHANNEL, expect.anything());
    expect(sendToUser).toHaveBeenCalledWith(USER, expect.anything());
    expect(sendToPersonal).toHaveBeenCalledWith(USER, CATEGORY, expect.anything());
    expect(onPosted).toHaveBeenCalledWith(3);
  });

  it('one refused message does not stop the others', async () => {
    const onError = vi.fn();
    const sendToChannel = vi
      .fn<(id: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('closed'))
      .mockResolvedValue();
    const onPosted = vi.fn();
    const poller = createNoticePoller({
      api: { claimBotNotices: async () => ({ notices: [toChannel(), toChannel()] }) },
      sendToChannel,
      sendToUser: vi.fn(),
      sendToPersonal: vi.fn(),
      onPosted,
      onError,
    });
    await poller.pollNow();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onPosted).toHaveBeenCalledWith(1);
  });

  it('asks the site with the service key and checks its answer', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(JSON.stringify({ notices: [toChannel()] })),
    );
    const api = createApiClient({
      baseUrl: 'http://localhost:3000',
      fetch,
      serviceCredential: 'k'.repeat(32),
    });
    await expect(api.claimBotNotices()).resolves.toEqual({ notices: [toChannel()] });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://localhost:3000/api/bot/notices');
    expect(init?.method).toBe('POST');
  });
});
