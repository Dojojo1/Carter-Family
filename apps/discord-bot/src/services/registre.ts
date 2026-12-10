import type { RegistreMovement } from '@carter-family/contracts';

import type { ApiClient } from './api-client.js';

/** Ce que le bot lit d'un embed Discord. */
export interface EmbedLike {
  title: string | null;
  description: string | null;
}

// « **Alexandre Carter** a retiré 5x Kit de réparation » (accents facultatifs).
const LINE = /^\*\*(.+?)\*\*\s+a\s+(retir[ée]|d[ée]pos[ée])\s+(\d{1,7})\s*x\s*(.+?)\s*$/i;

/** Lit une ligne de registre d'entrepôt ; `null` si l'embed n'en est pas une. */
export function parseRegistreEmbed(
  embed: EmbedLike,
): Pick<RegistreMovement, 'actorName' | 'kind' | 'quantity' | 'itemName'> | null {
  if (!embed.title?.toLowerCase().includes('registre') || !embed.description) return null;
  const match = LINE.exec(embed.description.trim());
  if (!match) return null;
  const [, actorName = '', verb = '', quantity = '0', itemName = ''] = match;
  const parsed = Number(quantity);
  if (!actorName.trim() || !itemName.trim() || parsed < 1) return null;
  return {
    actorName: actorName.trim().slice(0, 80),
    kind: verb.toLowerCase().startsWith('retir') ? 'WITHDRAW' : 'DEPOSIT',
    quantity: parsed,
    itemName: itemName.trim().slice(0, 80),
  };
}

export interface MessageLike {
  id: string;
  channelId: string;
  /** Nom du salon (« entrepot-drogue-01 »), quand il en a un. */
  channelName?: string | null;
  createdAt: Date;
  embeds: readonly EmbedLike[];
}

/** Transmet au site chaque ligne de registre du message ; ne répond jamais dans Discord. */
export async function forwardRegistreMessage(
  message: MessageLike,
  api: Pick<ApiClient, 'postRegistreMovement'>,
) {
  const results = [];
  const { channelName } = message;
  for (const embed of message.embeds) {
    const line = parseRegistreEmbed(embed);
    if (!line) continue;
    results.push(
      await api.postRegistreMovement({
        ...line,
        channelId: message.channelId,
        ...(channelName ? { channelName: channelName.slice(0, 100) } : {}),
        messageId: message.id,
        at: message.createdAt.toISOString(),
      }),
    );
    // Un message de registre ne porte qu'une ligne ; l'identifiant du message sert de clé unique.
    break;
  }
  return results;
}
