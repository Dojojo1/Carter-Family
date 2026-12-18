import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const revalidatePath = vi.fn();
vi.mock('next/cache', () => ({ revalidatePath }));

const { changed, liveVersion } = await import('../src/server/live');

describe('mises à jour en direct', () => {
  it('augmente le numéro à chaque changement et revalide la page', () => {
    const start = liveVersion();
    expect(liveVersion()).toBe(start);
    changed('/gestion', 'layout');
    expect(liveVersion()).toBe(start + 1);
    expect(revalidatePath).toHaveBeenCalledWith('/gestion', 'layout');
  });
});
