import { describe, expect, it } from 'vitest';
import { idempotencyKeySchema, readinessResponseSchema } from '../src/index.js';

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
});
