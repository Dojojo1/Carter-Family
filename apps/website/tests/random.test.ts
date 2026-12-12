import { describe, expect, it } from 'vitest';
import { deal, shuffle } from '../src/server/random';

describe('photo bank draws', () => {
  it('shuffles a copy without losing items', () => {
    const items = [1, 2, 3, 4, 5];
    const out = shuffle(items);
    expect(out).not.toBe(items);
    expect([...out].sort()).toEqual(items);
  });

  it('shows every photo once before repeating, never twice in a row', () => {
    const items = ['a', 'b', 'c'];
    for (let run = 0; run < 200; run++) {
      const out = deal(items, 25);
      expect(out).toHaveLength(25);
      expect([...out.slice(0, 3)].sort()).toEqual(items);
      for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1]);
    }
  });

  it('repeats a single photo and handles an empty bank', () => {
    expect(deal(['a'], 3)).toEqual(['a', 'a', 'a']);
    expect(deal([], 3)).toEqual([]);
  });
});
