import { describe, expect, it } from 'vitest';
import { createDiscordAuthOptions } from '../src/server/auth';
import { verifyServiceToken } from '../src/server/service-token';

describe('auth fail-closed foundations', () => {
  it('disables Discord OAuth without credentials', () => {
    expect(createDiscordAuthOptions({})).toBeNull();
  });
  it('rejects partial configuration without exposing values', () => {
    expect(() =>
      createDiscordAuthOptions({ DISCORD_CLIENT_SECRET: 'sensitive-test-value' }),
    ).toThrow('Invalid Discord OAuth configuration');
  });
  it('refuses empty, short or incorrect service credentials', () => {
    expect(verifyServiceToken(undefined, '')).toBe(false);
    expect(verifyServiceToken('short', 'short')).toBe(false);
    expect(verifyServiceToken('b'.repeat(32), 'a'.repeat(32))).toBe(false);
    expect(verifyServiceToken('a'.repeat(32), 'a'.repeat(32))).toBe(true);
  });
  it('uses identify only, JWT sessions and secure cookies for HTTPS', () => {
    const options = createDiscordAuthOptions({
      NEXTAUTH_SECRET: 's'.repeat(32),
      DISCORD_CLIENT_ID: '123456789012345678',
      DISCORD_CLIENT_SECRET: 'unit-test-only',
      NEXTAUTH_URL: 'https://management.example',
    });
    expect(options?.session?.strategy).toBe('jwt');
    expect(options?.useSecureCookies).toBe(true);
    expect(options?.providers).toHaveLength(1);
  });
  it('rejects unencrypted external OAuth URLs', () => {
    expect(() =>
      createDiscordAuthOptions({
        NEXTAUTH_SECRET: 's'.repeat(32),
        DISCORD_CLIENT_ID: '123',
        DISCORD_CLIENT_SECRET: 'unit-test-only',
        NEXTAUTH_URL: 'http://management.example',
      }),
    ).toThrow('Invalid Discord OAuth configuration');
  });
});
