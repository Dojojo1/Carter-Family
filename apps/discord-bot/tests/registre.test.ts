import { describe, expect, it, vi } from 'vitest';

import { forwardRegistreMessage, parseRegistreEmbed } from '../src/services/registre.js';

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

  it('ignores anything that is not a log line', () => {
    expect(parseRegistreEmbed({ title: 'Annonce', description: '**A** a retiré 5x B' })).toBeNull();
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
