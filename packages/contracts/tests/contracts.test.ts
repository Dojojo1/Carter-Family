import { describe, expect, it } from 'vitest';
import {
  discordRolesSyncRequestSchema,
  idempotencyKeySchema,
  readinessResponseSchema,
} from '../src/index.js';

describe('contrats techniques', () => {
  it('refuse une disponibilité contradictoire', () => {
    expect(
      readinessResponseSchema.safeParse({
        status: 'ready',
        checks: { database: 'down' },
      }).success,
    ).toBe(false);
  });

  it('limite les clés d’idempotence à un format borné', () => {
    expect(idempotencyKeySchema.safeParse('request-2026-unique-key').success).toBe(true);
    expect(idempotencyKeySchema.safeParse('short').success).toBe(false);
    expect(idempotencyKeySchema.safeParse('key-with-newline\nsecret').success).toBe(false);
    expect(idempotencyKeySchema.safeParse('a'.repeat(129)).success).toBe(false);
  });

  it('n’accepte des rôles Discord que bien formés et sans doublon', () => {
    const lead = { id: '900000000000000001', name: 'Lead', color: 0x8b1e2d, position: 3 };
    expect(discordRolesSyncRequestSchema.safeParse({ roles: [lead] }).success).toBe(true);
    expect(discordRolesSyncRequestSchema.safeParse({ roles: [lead, lead] }).success).toBe(false);
    expect(
      discordRolesSyncRequestSchema.safeParse({ roles: [{ ...lead, id: 'not-a-snowflake' }] })
        .success,
    ).toBe(false);
    expect(
      discordRolesSyncRequestSchema.safeParse({ roles: [{ ...lead, color: 0x1000000 }] }).success,
    ).toBe(false);
  });
});
