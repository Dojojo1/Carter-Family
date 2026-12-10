import { describe, expect, it, vi } from 'vitest';
import { bootstrapOwner } from '../src/server/owner';
import { usernameSchema } from '../src/server/username';

function fakePrisma(owners: number) {
  const prisma = {
    account: { count: vi.fn(async () => owners), upsert: vi.fn(async () => ({})) },
    grade: { count: vi.fn(async () => 1), createMany: vi.fn(async () => ({})) },
    $transaction: vi.fn(async (run: (tx: unknown) => Promise<unknown>) => run(prisma)),
  };
  return prisma as unknown as Parameters<typeof bootstrapOwner>[0];
}

describe('owner account from the server environment', () => {
  it('does nothing without the variables', async () => {
    expect(await bootstrapOwner(fakePrisma(0), {})).toBe('skipped');
  });

  it('refuses a bad name or a short password', async () => {
    expect(
      await bootstrapOwner(fakePrisma(0), {
        GESTION_OWNER: 'a',
        GESTION_OWNER_PASSWORD: 'x'.repeat(20),
      }),
    ).toBe('invalid');
    expect(
      await bootstrapOwner(fakePrisma(0), {
        GESTION_OWNER: 'patron',
        GESTION_OWNER_PASSWORD: 'court',
      }),
    ).toBe('invalid');
  });

  it('creates the owner once, never over an existing one', async () => {
    const env = { GESTION_OWNER: 'Patron', GESTION_OWNER_PASSWORD: 'x'.repeat(20) };
    const empty = fakePrisma(0);
    expect(await bootstrapOwner(empty, env)).toBe('created');
    expect(empty.account.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { username: 'patron' } }),
    );
    const taken = fakePrisma(1);
    expect(await bootstrapOwner(taken, env)).toBe('exists');
    expect(taken.account.upsert).not.toHaveBeenCalled();
  });
});

describe('account usernames', () => {
  it('accepts spaces, in lower case, extra spaces removed', () => {
    expect(usernameSchema.parse('  Mr   Carter ')).toBe('mr carter');
    expect(usernameSchema.parse('jean-luc.2')).toBe('jean-luc.2');
  });

  it('refuses names that are too short, too long or with other signs', () => {
    expect(usernameSchema.safeParse('a ').success).toBe(false);
    expect(usernameSchema.safeParse('x'.repeat(33)).success).toBe(false);
    expect(usernameSchema.safeParse('mr@carter').success).toBe(false);
  });
});
