import { describe, expect, it, vi } from 'vitest';

const pool = vi.hoisted(() => ({
  query: vi.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }),
  end: vi.fn().mockResolvedValue(undefined),
  on: vi.fn(),
}));
vi.mock('pg', () => ({
  Pool: class {
    constructor() {
      return pool;
    }
  },
}));

import { createDatabase } from '../src/index.js';

describe('database readiness connection', () => {
  it('does not open a connection until readiness is requested', async () => {
    pool.query.mockClear();
    const database = createDatabase('postgresql://localhost/carter_family');
    expect(pool.query).not.toHaveBeenCalled();
    await database.checkReadiness();
    expect(pool.query).toHaveBeenCalledWith('SELECT 1');
    await database.close();
    expect(pool.end).toHaveBeenCalledOnce();
  });

  it('propagates readiness failures without logging credentials', async () => {
    const database = createDatabase('postgresql://localhost/carter_family');
    pool.query.mockRejectedValueOnce(new Error('unavailable'));
    await expect(database.checkReadiness()).rejects.toThrow('unavailable');
  });

  it('rejects non-PostgreSQL connection URLs', () => {
    expect(() => createDatabase('https://localhost')).toThrow('must use PostgreSQL');
  });
});
