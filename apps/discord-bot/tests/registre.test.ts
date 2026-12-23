import { describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '../src/services/api-client.js';
import {
  createRegistreQueue,
  forwardRegistreMessage,
  parseRegistreEmbed,
} from '../src/services/registre.js';

const title = '📦・registre-Entrepot 1t';

describe('warehouse log lines', () => {
  it('reads withdrawals and deposits', () => {
    expect(
      parseRegistreEmbed({
        title,
        description: '**Alexandre Carter** a retiré 5x Kit de réparation',
      }),
    ).toEqual({
      actorName: 'Alexandre Carter',
      kind: 'WITHDRAW',
      quantity: 5,
      itemName: 'Kit de réparation',
    });
    expect(
      parseRegistreEmbed({
        title,
        description: '**Alexandre Carter** a déposé 4x Bidon d’essence',
      }),
    ).toMatchObject({ kind: 'DEPOSIT', quantity: 4, itemName: 'Bidon d’essence' });
  });

  it('reads a log line whatever the title (some safes are titled with the place name)', () => {
    expect(
      parseRegistreEmbed({
        title: 'Luna House',
        description: '**Luna Frost-carter** a déposé 2x Carte de collection',
      }),
    ).toMatchObject({
      actorName: 'Luna Frost-carter',
      kind: 'DEPOSIT',
      quantity: 2,
      itemName: 'Carte de collection',
    });
  });

  it('ignores anything that is not a log line', () => {
    expect(parseRegistreEmbed({ title, description: 'Bonjour à tous' })).toBeNull();
    expect(parseRegistreEmbed({ title, description: '**A** a retiré 0x B' })).toBeNull();
    expect(parseRegistreEmbed({ title, description: null })).toBeNull();
  });

  it('forwards one line per message with its Discord identifiers', async () => {
    const postRegistreMovement = vi.fn(async () => ({ status: 'recorded' as const }));
    await forwardRegistreMessage(
      {
        id: '900000000000000500',
        channelId: '900000000000000400',
        channelName: '📦・entrepot-drogue-01',
        createdAt: new Date('2026-12-08T20:00:00Z'),
        embeds: [{ title, description: '**Lucia Carter** a retiré 10x Pochon de coke' }],
      },
      { postRegistreMovement },
    );
    expect(postRegistreMovement).toHaveBeenCalledWith({
      actorName: 'Lucia Carter',
      kind: 'WITHDRAW',
      quantity: 10,
      itemName: 'Pochon de coke',
      channelId: '900000000000000400',
      channelName: '📦・entrepot-drogue-01',
      messageId: '900000000000000500',
      at: '2026-12-08T20:00:00.000Z',
    });
  });
});

describe('log lines while the website is down', () => {
  const line = (n: number) => ({
    id: `80000000000000000${n}`,
    channelId: '900000000000000001',
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, n)),
    embeds: [{ title: 'Registre', description: `**Membre** a déposé ${n}x Objet` }],
  });

  it('waits for the website and keeps the order', async () => {
    const sent: number[] = [];
    let down = 2;
    const api = {
      postRegistreMovement: vi.fn(async (movement: { quantity: number }) => {
        if (down > 0) {
          down -= 1;
          throw new ApiClientError('REQUEST_FAILED', 502);
        }
        sent.push(movement.quantity);
        return { status: 'recorded' as const };
      }),
    };
    const onWaiting = vi.fn();
    const onError = vi.fn();
    const queue = createRegistreQueue(api, { retryMs: 1, onWaiting, onError });
    void queue.push(line(1));
    await queue.push(line(2));

    expect(sent).toEqual([1, 2]);
    expect(onWaiting).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it('gives up on a refusal, without blocking the next lines', async () => {
    const api = {
      postRegistreMovement: vi
        .fn()
        .mockRejectedValueOnce(new ApiClientError('REQUEST_FAILED', 401))
        .mockResolvedValue({ status: 'recorded' }),
    };
    const onError = vi.fn();
    const queue = createRegistreQueue(api, { retryMs: 1, onError });
    void queue.push(line(1));
    await queue.push(line(2));

    expect(onError).toHaveBeenCalledOnce();
    expect(api.postRegistreMovement).toHaveBeenCalledTimes(2);
  });
});
