import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActionServer, refusalOf } from '../src/services/action-server.js';

const KEY = 'k'.repeat(32);
const CHANNEL = '900000000000000020';
const POSTED = { channelId: CHANNEL, messageId: '900000000000000060' };
const action = {
  nonce: 'abc123',
  notice: { to: { type: 'channel', id: CHANNEL }, content: '[Test]' },
};

let close = async () => {};
afterEach(() => close());

async function door(postNotice = vi.fn(async () => POSTED)) {
  const server = createActionServer({ credential: KEY, postNotice, onError: vi.fn() });
  const port = await server.listen(0);
  close = server.close;
  const send = (body: unknown, key = KEY, path = '/actions/post') =>
    fetch(`http://127.0.0.1:${port}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  return { postNotice, send };
}

describe('private door for the website (ADR 0036)', () => {
  it('posts the message with the order number and answers with it', async () => {
    const { postNotice, send } = await door();
    const response = await send(action);
    expect(await response.json()).toEqual({ ok: true, message: POSTED });
    expect(postNotice).toHaveBeenCalledWith(action.notice, 'abc123');
  });

  it('refuses a wrong key, a bad order and an unknown path without acting', async () => {
    const { postNotice, send } = await door();
    expect((await send(action, 'x'.repeat(32))).status).toBe(401);
    expect((await send(action, '')).status).toBe(401);
    expect((await send('{nope')).status).toBe(400);
    expect((await send({ ...action, nonce: 'NOT VALID!' })).status).toBe(400);
    expect((await send(action, KEY, '/other')).status).toBe(404);
    expect(postNotice).not.toHaveBeenCalled();
  });

  it('turns a Discord refusal into a reason for the website', async () => {
    const { send } = await door(
      vi.fn(async () => {
        throw Object.assign(new Error('Missing Permissions'), { code: 50013 });
      }),
    );
    expect(await (await send(action)).json()).toEqual({
      ok: false,
      refusal: 'MISSING_PERMISSIONS',
    });
    expect(refusalOf(new Error('NOTICE_CHANNEL_UNAVAILABLE'))).toBe('CHANNEL_UNAVAILABLE');
    expect(refusalOf(Object.assign(new Error(), { code: 10003 }))).toBe('CHANNEL_UNAVAILABLE');
    expect(refusalOf(new Error('boom'))).toBe('DISCORD_ERROR');
  });
});
