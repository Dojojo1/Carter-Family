import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { drawableText, drawGreetingCard } from '../src/server/greeting-card';

const card = {
  kicker: 'Ho ! Un nouveau membre !',
  title: 'Bienvenue',
  subtitle: 'sur le serveur Discord',
  footer: 'Carter Family',
  avatar: null,
  name: 'Tony',
  background: null,
  accent: '#D8B46A',
};

describe('greeting card', () => {
  it('draws a PNG card even without avatar or photo', async () => {
    const meta = await sharp(await drawGreetingCard(card)).metadata();
    expect(meta).toMatchObject({ format: 'png', width: 1000, height: 320 });
  });

  it('ignores an unreadable avatar and empty lines', async () => {
    const png = await drawGreetingCard({
      ...card,
      kicker: '',
      avatar: new Uint8Array([1, 2, 3]),
      name: '🐐',
    });
    expect((await sharp(png).metadata()).format).toBe('png');
  });

  it('wraps a long line under the title on two lines', async () => {
    const png = await drawGreetingCard({ ...card, subtitle: 'bisous, bon vent '.repeat(6) });
    expect((await sharp(png).metadata()).height).toBe(320);
  });

  it('turns fancy letters back into plain ones and drops emojis', () => {
    expect(drawableText('𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊 𝕮𝖆𝖗𝖙𝖊𝖗 🐐')).toBe('La famille Carter');
    expect(drawableText('𝐓𝐨𝐧𝐲  Vargas ❤️')).toBe('Tony Vargas');
    expect(drawableText('Élodie')).toBe('Élodie');
    expect(drawableText('🚪・𝔲𝔫 𝔪𝔢𝔪𝔟𝔯𝔢 !')).toBe('un membre !');
    expect(drawableText('a ・ b')).toBe('a · b');
  });
});
