import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { drawableText, drawGreetingCard, letterStyle } from '../src/server/greeting-card';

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

  it('recognises gothic and script letters, line by line', () => {
    expect(letterStyle('𝔰𝔢𝔩𝔢𝔢𝔪, 𝔞̀ 𝔩𝔢 𝔯𝔢𝔳𝔬𝔶𝔲𝔯')).toBe('fraktur');
    expect(letterStyle('𝖉𝖆𝖓𝖘 𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊 𝕮𝖆𝖗𝖙𝖊𝖗 🐐')).toBe('boldFraktur');
    expect(letterStyle('ℭ𝔞𝔯𝔱𝔢𝔯')).toBe('fraktur');
    expect(letterStyle('𝓑𝓲𝓮𝓷𝓿𝓮𝓷𝓾𝓮')).toBe('script');
    expect(letterStyle('Bienvenue Tony')).toBeNull();
    // une seule lettre spéciale dans une phrase normale : police normale
    expect(letterStyle('Bienvenue 𝔗ony Vargas')).toBeNull();
  });

  it('draws gothic lines with their font', async () => {
    const png = await drawGreetingCard({ ...card, title: '𝕭𝖎𝖊𝖓𝖛𝖊𝖓𝖚𝖊', subtitle: '𝔞̀ 𝔩𝔞 𝔣𝔞𝔪𝔦𝔩𝔩𝔢' });
    expect((await sharp(png).metadata()).width).toBe(1000);
  });

  it('turns fancy letters back into plain ones and drops emojis', () => {
    expect(drawableText('𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊 𝕮𝖆𝖗𝖙𝖊𝖗 🐐')).toBe('La famille Carter');
    expect(drawableText('𝐓𝐨𝐧𝐲  Vargas ❤️')).toBe('Tony Vargas');
    expect(drawableText('Élodie')).toBe('Élodie');
    expect(drawableText('🚪・𝔲𝔫 𝔪𝔢𝔪𝔟𝔯𝔢 !')).toBe('un membre !');
    expect(drawableText('a ・ b')).toBe('a · b');
  });
});
