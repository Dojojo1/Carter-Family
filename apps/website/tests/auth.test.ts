import { describe, expect, it } from 'vitest';
import {
  authorizeUrl,
  gradeAfterLogin,
  nameCandidates,
  readDiscordLoginConfig,
  topGrade,
} from '../src/server/discord-login';
import { accessRoleId, gradeForRoles } from '../src/server/discord-members';
import { verifyServiceToken } from '../src/server/service-token';

const DISCORD_ENV = {
  DISCORD_CLIENT_ID: '123456789012345678',
  DISCORD_CLIENT_SECRET: 'unit-test-only',
  DISCORD_GUILD_ID: '223456789012345678',
  DISCORD_ACCESS_ROLE_ID: '323456789012345678',
  SITE_URL: 'https://gestion.example',
};

describe('auth fail-closed foundations', () => {
  it('refuses empty, short or incorrect service credentials', () => {
    expect(verifyServiceToken(undefined, '')).toBe(false);
    expect(verifyServiceToken('short', 'short')).toBe(false);
    expect(verifyServiceToken('b'.repeat(32), 'a'.repeat(32))).toBe(false);
    expect(verifyServiceToken('a'.repeat(32), 'a'.repeat(32))).toBe(true);
  });
});

describe('Discord login configuration', () => {
  it('is off without a complete and valid configuration', () => {
    expect(readDiscordLoginConfig({})).toBeNull();
    expect(readDiscordLoginConfig({ ...DISCORD_ENV, DISCORD_ACCESS_ROLE_ID: '' })).toBeNull();
    expect(readDiscordLoginConfig({ ...DISCORD_ENV, DISCORD_GUILD_ID: '123' })).toBeNull();
    expect(
      readDiscordLoginConfig({ ...DISCORD_ENV, SITE_URL: 'http://gestion.example' }),
    ).toBeNull();
  });

  it('builds the callback from the public address and asks only for identity and roles', () => {
    const config = readDiscordLoginConfig(DISCORD_ENV);
    expect(config?.redirectUri).toBe('https://gestion.example/gestion/discord/retour');
    const url = new URL(authorizeUrl(config!, 'state-value'));
    expect(url.searchParams.get('scope')).toBe('identify guilds.members.read');
    expect(url.searchParams.get('state')).toBe('state-value');
    expect(url.searchParams.get('redirect_uri')).toBe(config?.redirectUri);
    expect(url.toString()).not.toContain('unit-test-only');
  });
});

describe('Discord grade and name', () => {
  it('keeps the grade of the highest Discord role', () => {
    expect(
      topGrade([
        { id: 'recruit', rolePosition: 3 },
        { id: 'drug-manager', rolePosition: 9 },
      ])?.id,
    ).toBe('drug-manager');
    expect(topGrade([])).toBeNull();
  });

  it('drops a Discord grade without linked role, keeps a grade given on the site', () => {
    expect(gradeAfterLogin({ id: 'top' }, { id: 'manual', fromDiscord: false })).toBe('top');
    expect(gradeAfterLogin(null, { id: 'old', fromDiscord: true })).toBeNull();
    expect(gradeAfterLogin(null, { id: 'manual', fromDiscord: false })).toBe('manual');
    expect(gradeAfterLogin(null, null)).toBeNull();
  });

  it('suffixes a name already taken', () => {
    expect(nameCandidates('Léon', 3)).toEqual(['Léon', 'Léon 2', 'Léon 3']);
    expect(nameCandidates('', 1)).toEqual(['Membre']);
  });
});

describe('Discord members kept in step by the bot', () => {
  const grades = [
    { id: 'recruit', roleId: '900000000000000002', rolePosition: 2 },
    { id: 'manager', roleId: '900000000000000003', rolePosition: 8 },
  ];

  it('takes the highest linked role among the roles held', () => {
    expect(gradeForRoles(grades, ['900000000000000002', '900000000000000003'])?.id).toBe('manager');
    expect(gradeForRoles(grades, ['900000000000000002'])?.id).toBe('recruit');
    expect(gradeForRoles(grades, [])).toBeNull();
  });

  it('revokes nothing without a valid access role', () => {
    expect(accessRoleId({})).toBeNull();
    expect(accessRoleId({ DISCORD_ACCESS_ROLE_ID: 'abc' })).toBeNull();
    expect(accessRoleId({ DISCORD_ACCESS_ROLE_ID: '900000000000000001' })).toBe(
      '900000000000000001',
    );
  });
});
