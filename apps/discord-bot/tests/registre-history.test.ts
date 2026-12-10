import { describe, expect, it, vi } from 'vitest';

import type { RegistreMovement } from '@carter-family/contracts';

import { createRegistreHistory, HISTORY_PAGE_SIZE } from '../src/services/registre-history.js';
import type { MessageLike } from '../src/services/registre.js';

const CHANNEL = '900000000000000001';

/** Messages numérotés de 1 (le plus ancien) à `count` ; un sur trois n'est pas une ligne de registre. */
function history(count: number): MessageLike[] {
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1;
    return {
      id: `8000000000000${String(n).padStart(5, '0')}`,
      channelId: CHANNEL,
      channelName: 'entrepot-1t',
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, n)),
      embeds: [
        n % 3 === 0
          ? { title: 'Annonce', description: 'Bonjour' }
          : { title: 'Registre', description: `**Membre ${n}** a déposé ${n}x Objet` },
      ],
    };
  });
}

/** Lit l'historique comme Discord : pages du plus récent au plus ancien. */
function pager(messages: MessageLike[]) {
  const newestFirst = [...messages].reverse();
  return vi.fn(async (_channelId: string, before?: string) => {
    const start = before ? newestFirst.findIndex((message) => message.id === before) + 1 : 0;
    return newestFirst.slice(start, start + HISTORY_PAGE_SIZE);
  });
}

describe('warehouse history', () => {
  it('sends every log line of all pages, oldest first', async () => {
    const posted: RegistreMovement[] = [];
    const api = {
      postRegistreMovement: vi.fn(async (movement: RegistreMovement) => {
        posted.push(movement);
        return { status: 'recorded' as const };
      }),
    };
    const readPage = pager(history(250));
    const onRead = vi.fn();
    await createRegistreHistory({ api, readPage, onRead, onError: () => undefined }).read([
      CHANNEL,
    ]);

    expect(readPage).toHaveBeenCalledTimes(3);
    expect(posted).toHaveLength(167);
    expect(posted[0]?.quantity).toBe(1);
    expect(posted.at(-1)?.quantity).toBe(250);
    expect(onRead).toHaveBeenCalledWith(CHANNEL, { recorded: 167, duplicate: 0, ignored: 0 });
  });

  it('reads a channel once, and again after a failure', async () => {
    const api = { postRegistreMovement: vi.fn(async () => ({ status: 'duplicate' as const })) };
    const readPage = vi
      .fn<(channelId: string, before?: string) => Promise<MessageLike[]>>()
      .mockRejectedValueOnce(new Error('Discord unavailable'))
      .mockResolvedValue(history(2));
    const onError = vi.fn();
    const onRead = vi.fn();
    const reader = createRegistreHistory({ api, readPage, onRead, onError });

    await reader.read([CHANNEL]);
    expect(onError).toHaveBeenCalledOnce();
    await reader.read([CHANNEL]);
    await reader.read([CHANNEL]);
    expect(readPage).toHaveBeenCalledTimes(2);
    expect(onRead).toHaveBeenCalledOnce();
    expect(onRead).toHaveBeenCalledWith(CHANNEL, { recorded: 0, duplicate: 2, ignored: 0 });
  });
});
