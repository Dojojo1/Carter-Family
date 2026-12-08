import { describe, expect, it } from 'vitest';
import { generatePassword, hashPassword, verifyPassword } from '../src/server/password';
import { orderGrades } from '../src/server/discord-roles';
import { can } from '../src/server/permissions';
import { createSessionToken, readSessionToken } from '../src/server/session-token';

const SECRET = 'unit-test-secret-'.padEnd(40, 'x');

describe('passwords', () => {
  it('verifies the right password only and never stores it in clear', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).not.toContain('correct');
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('wrong password', hash)).toBe(false);
    expect(await verifyPassword('anything', 'not-a-hash')).toBe(false);
  });

  it('generates distinct temporary passwords', () => {
    expect(generatePassword()).toHaveLength(14);
    expect(generatePassword()).not.toBe(generatePassword());
  });
});

describe('session tokens', () => {
  it('round-trips the account id', () => {
    expect(readSessionToken(createSessionToken('acc_1', SECRET), SECRET)).toBe('acc_1');
  });

  it('rejects tampered, foreign or expired tokens', () => {
    const token = createSessionToken('acc_1', SECRET);
    const [data, signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'owner', exp: 9e9 })).toString('base64url');
    expect(readSessionToken(`${forged}.${signature}`, SECRET)).toBeNull();
    expect(readSessionToken(`${data}.bad`, SECRET)).toBeNull();
    expect(readSessionToken(token, 'another-secret'.padEnd(40, 'y'))).toBeNull();
    expect(readSessionToken(token, SECRET, Date.now() + 13 * 3600 * 1000)).toBeNull();
    expect(readSessionToken(undefined, SECRET)).toBeNull();
  });
});

describe('permissions', () => {
  it('grants everything to the owner and only checked boxes otherwise', () => {
    expect(can({ isOwner: true, grade: null }, 'permissions.manage')).toBe(true);
    const soldier = { isOwner: false, grade: { permissions: ['members.view'] } };
    expect(can(soldier, 'members.view')).toBe(true);
    expect(can(soldier, 'members.edit')).toBe(false);
    expect(can({ isOwner: false, grade: null }, 'members.view')).toBe(false);
  });
});

describe('grade order', () => {
  it('puts Discord grades first by role position, then manual grades in their order', () => {
    expect(
      orderGrades([
        { id: 'manual-b', rank: 5, rolePosition: null },
        { id: 'soldat', rank: 0, rolePosition: 2 },
        { id: 'manual-a', rank: 1, rolePosition: null },
        { id: 'lead', rank: 9, rolePosition: 8 },
      ]),
    ).toEqual(['lead', 'soldat', 'manual-a', 'manual-b']);
  });
});
