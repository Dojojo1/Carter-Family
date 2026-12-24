import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { botDoor, postThroughBot } = await import('../src/server/bot-actions');

const KEY = 'k'.repeat(32);
const door = { url: 'http://carter-bot:3001', credential: KEY };
const notice = { to: { type: 'channel' as const, id: '900000000000000020' }, content: '[Test]' };
const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe('orders to the bot through its private door (ADR 0036)', () => {
  it('is used only with an address and a long enough key', () => {
    expect(botDoor({})).toBeNull();
    expect(
      botDoor({ BOT_ACTION_URL: 'http://carter-bot:3001', BOT_ACTION_CREDENTIAL: 'short' }),
    ).toBeNull();
    expect(botDoor({ BOT_ACTION_URL: 'ftp://carter-bot', BOT_ACTION_CREDENTIAL: KEY })).toBeNull();
    expect(
      botDoor({ BOT_ACTION_URL: 'http://carter-bot:3001/x', BOT_ACTION_CREDENTIAL: KEY }),
    ).toEqual(door);
  });

  it('sends the order with the key and a fresh order number', async () => {
    const fetch = answer({
      ok: true,
      message: { channelId: '900000000000000020', messageId: '900000000000000060' },
    });
    await expect(postThroughBot(notice, door, fetch)).resolves.toEqual({ ok: true });
    await postThroughBot(notice, door, fetch);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe('http://carter-bot:3001/actions/post');
    expect(init?.headers).toMatchObject({ authorization: `Bearer ${KEY}` });
    const first = JSON.parse(String(init?.body)) as { nonce: string; notice: unknown };
    const second = JSON.parse(String(fetch.mock.calls[1]?.[1]?.body)) as { nonce: string };
    expect(first.notice).toEqual(notice);
    expect(first.nonce).toMatch(/^[a-z0-9]{24}$/);
    expect(second.nonce).not.toBe(first.nonce);
  });

  it('explains a refusal, a wrong key, and a bot that does not answer', async () => {
    await expect(
      postThroughBot(notice, door, answer({ ok: false, refusal: 'MISSING_PERMISSIONS' })),
    ).resolves.toEqual({
      error: expect.stringMatching(/droit/),
    });
    await expect(
      postThroughBot(notice, door, answer({ error: 'UNAUTHORIZED' }, 401)),
    ).resolves.toEqual({
      error: expect.stringMatching(/BOT_ACTION_CREDENTIAL/),
    });
    await expect(postThroughBot(notice, door, answer({ weird: true }))).resolves.toEqual({
      error: expect.stringMatching(/illisible/),
    });
    const down = vi.fn<typeof fetch>(async () => {
      throw new Error('ECONNREFUSED');
    });
    await expect(postThroughBot(notice, door, down)).resolves.toEqual({ offline: true });
  });
});
