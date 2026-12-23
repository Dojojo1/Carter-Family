import { describe, expect, it } from 'vitest';

import { greetingMessage } from '../src/events/greetings.js';
import { formatNotice } from '../src/services/notices.js';
import {
  buildTranscript,
  MAX_PHOTO_BYTES,
  pickPhotos,
  readCustomId,
  type TicketMessage,
} from '../src/services/recruitment.js';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 23, 12, minute));
const photo = (contentType: string | null, size = 1000) => ({
  url: 'https://x/a',
  contentType,
  size,
});
const message = (over: Partial<TicketMessage>): TicketMessage => ({
  author: 'Tony',
  bot: false,
  createdAt: at(0),
  content: '',
  attachments: [],
  ...over,
});

describe('recruitment buttons and windows', () => {
  it('reads the bot custom ids and ignores the others', () => {
    expect(readCustomId('recruit:open')).toEqual({ kind: 'open' });
    expect(readCustomId('recruit:next:2')).toEqual({ kind: 'step', step: 2 });
    expect(readCustomId('recruit:step:0')).toEqual({ kind: 'submit', step: 0 });
    expect(readCustomId('ticket:close')).toEqual({ kind: 'ticket', action: 'close' });
    expect(readCustomId('recruit:step:9')).toBeNull();
    expect(readCustomId('other')).toBeNull();
  });

  it('adds the « Candidater » button under the recruitment message only', () => {
    const notice = {
      to: { type: 'channel' as const, id: '123456789012345678' },
      embed: { title: 'Recrutement', description: '', color: 0 },
    };
    expect(formatNotice(notice).components).toBeUndefined();
    const withButton = formatNotice({
      ...notice,
      button: { id: 'recruit:open', label: 'Candidater', style: 3 },
    });
    expect(withButton.components?.[0]?.components[0]).toMatchObject({
      custom_id: 'recruit:open',
      label: 'Candidater',
      style: 3,
    });
  });
});

describe('closing a ticket', () => {
  it('keeps the messages oldest first and notes the attachments', () => {
    const transcript = buildTranscript([
      message({ createdAt: at(2), content: 'merci', author: 'Recruteur' }),
      message({ createdAt: at(1), content: 'voici', attachments: [photo('image/png')] }),
    ]);
    expect(transcript.map((l) => l.content)).toEqual(['voici [1 pièce(s) jointe(s)]', 'merci']);
  });

  it('takes at most three photos sent by people, in supported formats and sizes', () => {
    const photos = pickPhotos([
      message({ bot: true, attachments: [photo('image/png')] }),
      message({
        createdAt: at(1),
        attachments: [
          photo('image/gif'),
          photo('image/jpeg', MAX_PHOTO_BYTES + 1),
          photo('image/jpeg'),
          photo('image/webp'),
          photo('image/png'),
          photo('image/png'),
        ],
      }),
    ]);
    expect(photos.map((p) => p.mime)).toEqual(['image/jpeg', 'image/webp', 'image/png']);
  });
});

describe('welcome and goodbye', () => {
  it('pings only the person who arrived and joins the card', () => {
    const image = { name: 'bienvenue.png', data: Buffer.from('png').toString('base64') };
    const message = greetingMessage({
      channelId: '1',
      mentionUserId: '42',
      content: 'Salut',
      image,
    });
    expect(message).toMatchObject({
      content: 'Salut',
      allowedMentions: { roles: [], users: ['42'] },
    });
    expect(message.files?.[0]?.name).toBe('bienvenue.png');
    expect(message.files?.[0]?.attachment.toString()).toBe('png');
    expect(greetingMessage({ channelId: '1', content: 'Au revoir' }).allowedMentions.users).toEqual(
      [],
    );
  });
});
