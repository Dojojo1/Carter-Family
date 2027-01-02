import { describe, expect, it } from 'vitest';
import { sniffImage } from '../src/server/images';
import { generatePassword, hashPassword, verifyPassword } from '../src/server/password';
import { launderingRate, summarize } from '../src/server/accounting';
import { cleanFromRate } from '../src/utils/laundering';
import { orderGrades } from '../src/server/discord-roles';
import { can } from '../src/server/permissions';
import { createSessionToken, readSessionToken } from '../src/server/session-token';
import { splitSerial, stockLevel } from '../src/server/stock';
import {
  categoryFromChannel,
  isWarehouseChannel,
  warehouseNameFromChannel,
} from '../src/server/warehouse-channels';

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

describe('accounting', () => {
  it('counts income, expenses and laundering cost', () => {
    const totals = summarize([
      { kind: 'INCOME', money: 'DIRTY', amount: 10_000, cleanAmount: null, pending: false },
      { kind: 'EXPENSE', money: 'CLEAN', amount: 1_000, cleanAmount: null, pending: false },
      { kind: 'LAUNDERING', money: 'DIRTY', amount: 4_000, cleanAmount: 2_920, pending: false },
    ]);
    expect(totals).toEqual({
      income: 10_000,
      expense: 2_080,
      profit: 7_920,
      clean: 1_920,
      dirty: 6_000,
    });
    expect(launderingRate(4_000, 2_920)).toBe(73);
  });

  it('takes only the dirty money out while a laundering is pending', () => {
    const totals = summarize([
      { kind: 'INCOME', money: 'DIRTY', amount: 10_000, cleanAmount: null, pending: false },
      { kind: 'LAUNDERING', money: 'DIRTY', amount: 4_000, cleanAmount: 2_800, pending: true },
    ]);
    expect(totals).toEqual({ income: 10_000, expense: 0, profit: 10_000, clean: 0, dirty: 6_000 });
    expect(cleanFromRate(4_000, 70)).toBe(2_800);
    expect(cleanFromRate(333, 73)).toBe(243);
  });
});

describe('stock', () => {
  it('reads stock levels from thresholds', () => {
    expect(stockLevel(5, { urgentBelow: 10, okUpTo: 100 })).toBe('urgent');
    expect(stockLevel(50, { urgentBelow: 10, okUpTo: 100 })).toBe('ok');
    expect(stockLevel(150, { urgentBelow: 10, okUpTo: 100 })).toBe('high');
    expect(stockLevel(150, { urgentBelow: null, okUpTo: null })).toBeNull();
  });
});

describe('uploaded images', () => {
  it('recognises formats by their bytes only', () => {
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe('image/png');
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    const webp = new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ');
    expect(sniffImage(webp)).toBe('image/webp');
    expect(sniffImage(new TextEncoder().encode('<svg onload=alert(1)>'))).toBeNull();
  });
});

describe('register serial numbers', () => {
  it('splits the serial from the item name', () => {
    expect(splitSerial('Poing américain (HRR9HSYBTY)')).toEqual({
      name: 'Poing américain',
      serial: 'HRR9HSYBTY',
    });
    expect(splitSerial('M9A3 (ab12cd34)')).toEqual({ name: 'M9A3', serial: 'AB12CD34' });
  });

  it('keeps names without a serial untouched', () => {
    expect(splitSerial('Kit de réparation')).toEqual({ name: 'Kit de réparation', serial: null });
    expect(splitSerial('Pistolet (de combat)')).toEqual({
      name: 'Pistolet (de combat)',
      serial: null,
    });
  });
});

describe('warehouse category from the Discord channel', () => {
  it('reads the word after « entrepot », emojis and accents ignored', () => {
    expect(categoryFromChannel('📦・entrepot-drogue-01')).toBe('DRUGS');
    expect(categoryFromChannel('entrepôt-récolte-02')).toBe('RAW_MATERIALS');
    expect(categoryFromChannel('🍔┃entrepot-nourriture-01')).toBe('FOOD');
    expect(categoryFromChannel('entrepot-utilitaire-03')).toBe('HEIST_GEAR');
  });

  it('gives nothing for an unknown or missing name', () => {
    expect(categoryFromChannel('logs_drogue1')).toBe('DRUGS');
    expect(categoryFromChannel('logs-entrepot-labo')).toBe('LAB');
    expect(categoryFromChannel('logs_cave1')).toBeNull();
    expect(categoryFromChannel('registre-general')).toBeNull();
    expect(categoryFromChannel('entrepot-garage-01')).toBeNull();
    expect(categoryFromChannel(undefined)).toBeNull();
  });
});

describe('warehouses from Discord channels', () => {
  it('treats every « entrepot » channel as a warehouse', () => {
    expect(isWarehouseChannel('📦・entrepot-drogue-01')).toBe(true);
    expect(isWarehouseChannel('Entrepôt-labo')).toBe(true);
    expect(isWarehouseChannel('registre-general')).toBe(false);
    expect(isWarehouseChannel('logs_cave1')).toBe(true);
    expect(isWarehouseChannel('📋・logs_patate1')).toBe(true);
    expect(isWarehouseChannel('logs_')).toBe(false);
    expect(isWarehouseChannel('logs-moderation')).toBe(false);
  });

  it('gives the warehouse a readable name', () => {
    expect(warehouseNameFromChannel('📦・entrepot-drogue-01')).toBe('Entrepôt drogue 01');
    expect(warehouseNameFromChannel('entrepots_recolte')).toBe('Entrepôt recolte');
    expect(warehouseNameFromChannel('🔫')).toBe('Entrepôt');
    expect(warehouseNameFromChannel('logs-entrepot-labo')).toBe('Entrepôt labo');
    expect(warehouseNameFromChannel('📋・registre-luna-house')).toBe('Luna house');
    expect(warehouseNameFromChannel('logs_cave1')).toBe('Cave 1');
    expect(warehouseNameFromChannel('📋・logs_patate_2')).toBe('Patate 2');
  });
});
