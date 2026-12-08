import { describe, expect, it, vi } from 'vitest';
import { readReadiness } from '../src/server/readiness';

describe('readiness', () => {
  it('reports the database as disabled when it is not configured', async () => {
    expect(await readReadiness(null)).toEqual({
      status: 'ready',
      checks: { database: 'disabled' },
    });
  });

  it('probes an enabled database', async () => {
    const database = { checkReadiness: vi.fn().mockResolvedValue(undefined) };
    expect(await readReadiness(database)).toEqual({ status: 'ready', checks: { database: 'up' } });
    expect(database.checkReadiness).toHaveBeenCalledOnce();
  });

  it('reports a failing database without exposing the error', async () => {
    const database = { checkReadiness: vi.fn().mockRejectedValue(new Error('secret detail')) };
    expect(await readReadiness(database)).toEqual({
      status: 'not_ready',
      checks: { database: 'down' },
    });
  });
});
