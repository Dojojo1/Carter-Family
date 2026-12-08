import { describe, expect, it, vi } from 'vitest';
import { Client } from 'discord.js';

import { readBotEnvironment } from '../src/config/environment.js';
import { createDiscordClient } from '../src/integrations/discord-client.js';
import { createBotApiClient } from '../src/services/api.js';

describe('offline bot foundation', () => {
  it('starts configuration without Discord credentials', () => {
    const environment = readBotEnvironment({});
    expect(environment.API_BASE_URL).toBe('http://127.0.0.1:4000');
    expect(environment.API_TIMEOUT_MS).toBe(3000);
  });

  it('ignores a supplied token for configuration and never logs in', () => {
    const environment = readBotEnvironment({ DISCORD_BOT_TOKEN: 'not-a-real-token' });
    expect(environment).not.toHaveProperty('DISCORD_BOT_TOKEN');
    const login = vi.spyOn(Client.prototype, 'login');
    const client = createDiscordClient();
    expect(client.isReady()).toBe(false);
    expect(login).not.toHaveBeenCalled();
    client.destroy();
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
    expect(api.getHealth).toBeTypeOf('function');
    expect(api.getReadiness).toBeTypeOf('function');
  });
});
