import { describe, expect, it, vi } from 'vitest';

import type { RegistreMovement } from '@carter-family/contracts';

import { createRegistreHistory, HISTORY_PAGE_SIZE } from '../src/services/registre-history.js';
import { createRegistreQueue, type MessageLike } from '../src/services/registre.js';

const CHANNEL = '900000000000000001';
const messageId = (n: number) => `8000000000000${String(n).padStart(5, '0')}`;

/** Messages numérotés de 1 (le plus ancien) à `count` ; un sur trois n'est pas une ligne de registre. */
function history(count: number): MessageLike[] {
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1;
    return {
      id: messageId(n),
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

/** Lit l'historique comme Discord avec `after` : une page, du plus récent au plus ancien. */
function pager(messages: MessageLike[]) {
  return vi.fn(async (_channelId: string, after: string) =>
    messages
      .filter((message) => BigInt(message.id) > BigInt(after))
      .slice(0, HISTORY_PAGE_SIZE)
      .reverse(),
  );
}

function recordingApi() {
  const posted: RegistreMovement[] = [];
  const api = {
    postRegistreMovement: vi.fn(async (movement: RegistreMovement) => {
      posted.push(movement);
      return { status: 'recorded' as const };
    }),
  };
  return { api, posted };
}

describe('warehouse logs catch-up', () => {
  it('reads a new warehouse from the start, oldest first', async () => {
    const { api, posted } = recordingApi();
    const readPage = pager(history(250));
    const onRead = vi.fn();
    const queue = createRegistreQueue(api, { onError: () => undefined });
    await createRegistreHistory({ queue, readPage, onRead, onError: () => undefined }).read([
      { id: CHANNEL },
    ]);

    expect(readPage).toHaveBeenCalledTimes(3);
    expect(readPage).toHaveBeenNthCalledWith(1, CHANNEL, '0');
    expect(posted).toHaveLength(167);
    expect(posted[0]?.quantity).toBe(1);
    expect(posted.at(-1)?.quantity).toBe(250);
    expect(onRead).toHaveBeenCalledWith(CHANNEL, { recorded: 167, duplicate: 0, ignored: 0 });
  });

  it('reads only what was posted after the last recorded message', async () => {
    const { api, posted } = recordingApi();
    const readPage = pager(history(250));
    await createRegistreHistory({
      queue: createRegistreQueue(api, { onError: () => undefined }),
      readPage,
      onRead: () => undefined,
      onError: () => undefined,
    }).read([{ id: CHANNEL, lastMessageId: messageId(245) }]);

    expect(readPage).toHaveBeenCalledOnce();
    expect(posted.map((movement) => movement.quantity)).toEqual([247, 248, 250]);
  });

  it('reads a channel once, and again after a failure', async () => {
    const api = { postRegistreMovement: vi.fn(async () => ({ status: 'duplicate' as const })) };
    const readPage = vi
      .fn<(channelId: string, after: string) => Promise<MessageLike[]>>()
      .mockRejectedValueOnce(new Error('Discord unavailable'))
      .mockResolvedValue(history(2));
    const onError = vi.fn();
    const onRead = vi.fn();
    const queue = createRegistreQueue(api, { onError: () => undefined });
    const reader = createRegistreHistory({ queue, readPage, onRead, onError });

    await reader.read([{ id: CHANNEL }]);
    expect(onError).toHaveBeenCalledOnce();
    await reader.read([{ id: CHANNEL }]);
    await reader.read([{ id: CHANNEL }]);
    expect(readPage).toHaveBeenCalledTimes(2);
    expect(onRead).toHaveBeenCalledOnce();
    expect(onRead).toHaveBeenCalledWith(CHANNEL, { recorded: 0, duplicate: 2, ignored: 0 });
  });

  it('checks the whole log the first time, then only after the last checked message', async () => {
    const { api } = recordingApi();
    const readPage = pager(history(150));
    const onChecked = vi.fn(async () => ({ saved: true }));
    const queue = createRegistreQueue(api, { onError: () => undefined });
    const logs = createRegistreHistory({
      queue,
      readPage,
      onRead: () => undefined,
      onChecked,
      onError: () => undefined,
    });
    // dernier message enregistré connu : la vérification relit quand même depuis le début
    await logs.rereadAll([{ id: CHANNEL, lastMessageId: messageId(150) }]);
    expect(readPage).toHaveBeenNthCalledWith(1, CHANNEL, '0');
    expect(onChecked).toHaveBeenCalledWith(CHANNEL, messageId(150));

    readPage.mockClear();
    await logs.rereadAll([{ id: CHANNEL, checkedMessageId: messageId(120) }]);
    // vérifié jusqu'à 150 par la première passe : la suivante reprend après lui
    expect(readPage).toHaveBeenCalledWith(CHANNEL, messageId(150));
  });
});
