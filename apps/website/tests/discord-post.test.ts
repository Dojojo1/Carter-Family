import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { discordMessageBody, postToChannel, siteBotToken } =
  await import('../src/server/discord-post');

const CHANNEL = '900000000000000020';
const TOKEN = 't'.repeat(30);
const panel = {
  to: { type: 'channel' as const, id: CHANNEL },
  embed: { title: 'Recrutement', description: 'Rejoins-nous', color: 0xd8b46a },
  button: { id: 'recruit:open' as const, label: 'Candidater', style: 3 as const },
};

describe('site posting on Discord (ADR 0036)', () => {
  it('builds the same message as the bot, with no mention allowed by default', () => {
    expect(discordMessageBody(panel)).toEqual({
      embeds: [panel.embed],
      components: [
        {
          type: 1,
          components: [{ type: 2, style: 3, custom_id: 'recruit:open', label: 'Candidater' }],
        },
      ],
      allowed_mentions: { parse: [], roles: [], users: [] },
    });
  });

  it('posts with the bot key and reports success', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response('{}'));
    await expect(postToChannel(panel, TOKEN, fetch)).resolves.toBeNull();
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe(`https://discord.com/api/v10/channels/${CHANNEL}/messages`);
    expect(init?.headers).toMatchObject({ authorization: `Bot ${TOKEN}` });
  });

  it('sends a card as an attached file', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response('{}'));
    const image = { name: 'bienvenue.png', data: Buffer.from('png').toString('base64') };
    await postToChannel({ to: panel.to, content: '[Test]', image }, TOKEN, fetch);
    const body = fetch.mock.calls[0]?.[1]?.body as FormData;
    expect(JSON.parse(String(body.get('payload_json')))).toMatchObject({
      content: '[Test]',
      attachments: [{ id: 0, filename: 'bienvenue.png' }],
    });
    expect((body.get('files[0]') as File).name).toBe('bienvenue.png');
  });

  it('explains a refusal from Discord', async () => {
    const answer = (status: number) =>
      postToChannel(panel, TOKEN, async () => new Response('{}', { status }));
    await expect(answer(403)).resolves.toMatch(/droit/);
    await expect(answer(404)).resolves.toMatch(/introuvable/);
    await expect(
      postToChannel(panel, TOKEN, async () => {
        throw new Error('offline');
      }),
    ).resolves.toMatch(/ne répond pas/);
  });

  it('posts only when the site has a valid bot key', () => {
    vi.stubEnv('DISCORD_BOT_TOKEN', '');
    expect(siteBotToken()).toBeNull();
    vi.stubEnv('DISCORD_BOT_TOKEN', 'bad key with spaces and more text');
    expect(siteBotToken()).toBeNull();
    vi.stubEnv('DISCORD_BOT_TOKEN', TOKEN);
    expect(siteBotToken()).toBe(TOKEN);
    vi.unstubAllEnvs();
  });
});
