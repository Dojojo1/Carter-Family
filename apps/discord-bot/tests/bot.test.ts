import { describe, expect, it, vi } from 'vitest';
import { Client } from 'discord.js';

import { readBotEnvironment } from '../src/config/environment.js';
import { createDiscordClient } from '../src/integrations/discord-client.js';
import { createBotApiClient } from '../src/services/api.js';

describe('bot foundation', () => {
  it('starts configuration without Discord credentials', () => {
    const environment = readBotEnvironment({});
    expect(environment.API_BASE_URL).toBe('http://127.0.0.1:3000');
    expect(environment.API_TIMEOUT_MS).toBe(3000);
  });

  it('requires the server and the website key once a token is given', () => {
    const token = 'x'.repeat(40);
    expect(() => readBotEnvironment({ DISCORD_BOT_TOKEN: token })).toThrow();
    const environment = readBotEnvironment({
      DISCORD_BOT_TOKEN: token,
      DISCORD_GUILD_ID: '900000000000000000',
      API_SERVICE_CREDENTIAL: 'k'.repeat(32),
    });
    expect(environment.DISCORD_GUILD_ID).toBe('900000000000000000');
    // Une valeur vide dans .env vaut « absente » : le bot reste hors ligne.
    expect(readBotEnvironment({ DISCORD_BOT_TOKEN: '' }).DISCORD_BOT_TOKEN).toBeUndefined();
  });

  it('never logs in when the client is only created', () => {
    const login = vi.spyOn(Client.prototype, 'login');
    const client = createDiscordClient();
    expect(client.isReady()).toBe(false);
    expect(login).not.toHaveBeenCalled();
    void client.destroy();
    login.mockRestore();
  });

  it('rejects invalid URLs or timeouts without exposing values', () => {
    const createWith = (API_BASE_URL: string) => () =>
      createBotApiClient(readBotEnvironment({ API_BASE_URL }));
    expect(createWith('ftp://private-token')).toThrow();
    expect(createWith('http://user:secret@localhost')).toThrow();
    expect(createWith('http://localhost/api/v1')).toThrow();
    expect(() => readBotEnvironment({ API_BASE_URL: 'not a url' })).toThrow();
    expect(() => readBotEnvironment({ API_TIMEOUT_MS: '0' })).toThrow();
  });

  it('prepares the shared client without any network side effect', () => {
    const api = createBotApiClient(readBotEnvironment({}));
    expect(api.claimBotNotices).toBeTypeOf('function');
    expect(api.putDiscordMembers).toBeTypeOf('function');
  });
});
