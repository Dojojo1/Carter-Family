import type { BotNotice, BotNoticesResponse } from '@carter-family/contracts';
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

  const POSTED = { channelId: CHANNEL, messageId: '900000000000000060' };
  const sent = () => vi.fn(async () => POSTED);
  const poller = (
    claimed: Partial<BotNoticesResponse>,
    over: Partial<Parameters<typeof createNoticePoller>[0]> = {},
  ) => {
    const options = {
      api: {
        claimBotNotices: async () => ({
          notices: [],
          deletions: [],
          rereadRegistres: false,
          ...claimed,
        }),
        reportPostedNotices: vi.fn(async () => ({ recorded: 1 })),
      },
      sendToChannel: sent(),
      sendToUser: sent(),
      sendToPersonal: sent(),
      deleteMessage: vi.fn(async () => {}),
      onPosted: vi.fn(),
      onError: vi.fn(),
      ...over,
    };
    return { options, poller: createNoticePoller(options) };
  };

  it('asks for a reread of the warehouse logs only when the site wants one', async () => {
    const onRereadRegistres = vi.fn();
    await poller({}, { onRereadRegistres }).poller.pollNow();
    expect(onRereadRegistres).not.toHaveBeenCalled();
    await poller({ rereadRegistres: true }, { onRereadRegistres }).poller.pollNow();
    expect(onRereadRegistres).toHaveBeenCalledOnce();
  });

  it('posts in the channel, in private or in the personal channel, where the site says', async () => {
    const { options, poller: p } = poller({
      notices: [
        toChannel(),
        { to: { type: 'user', id: USER }, embed },
        { to: { type: 'personal', id: USER, categoryId: CATEGORY }, embed },
      ],
    });
    await p.pollNow();
    expect(options.sendToChannel).toHaveBeenCalledWith(CHANNEL, expect.anything());
    expect(options.sendToUser).toHaveBeenCalledWith(USER, expect.anything());
    expect(options.sendToPersonal).toHaveBeenCalledWith(USER, CATEGORY, expect.anything());
    expect(options.onPosted).toHaveBeenCalledWith(3);
    // Sans repère, rien à rendre au site.
    expect(options.api.reportPostedNotices).not.toHaveBeenCalled();
  });

  it('one refused message does not stop the others', async () => {
    const sendToChannel = vi
      .fn<(id: string) => Promise<typeof POSTED>>()
      .mockRejectedValueOnce(new Error('closed'))
      .mockResolvedValue(POSTED);
    const { options, poller: p } = poller(
      { notices: [toChannel(), toChannel()] },
      { sendToChannel },
    );
    await p.pollNow();
    expect(options.onError).toHaveBeenCalledTimes(1);
    expect(options.onPosted).toHaveBeenCalledWith(1);
  });

  it('gives back the messages posted under a site ref, and deletes the ones asked', async () => {
    const gone = { channelId: CHANNEL, messageId: '900000000000000070' };
    const { options, poller: p } = poller({
      notices: [toChannel({ ref: 'event:abc' }), toChannel()],
      deletions: [gone],
    });
    await p.pollNow();
    expect(options.api.reportPostedNotices).toHaveBeenCalledWith([{ ref: 'event:abc', ...POSTED }]);
    expect(options.deleteMessage).toHaveBeenCalledWith(gone);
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
    // Un site sans effacements répond quand même un contrat complet.
    await expect(api.claimBotNotices()).resolves.toEqual({
      notices: [toChannel()],
      deletions: [],
      rereadRegistres: false,
    });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('http://localhost:3000/api/bot/notices');
    expect(init?.method).toBe('POST');
  });
});
