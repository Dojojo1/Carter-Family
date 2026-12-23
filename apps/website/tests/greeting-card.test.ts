import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { drawGreetingCard } from '../src/server/greeting-card';

describe('greeting card', () => {
  it('draws a PNG card even without avatar or photo', async () => {
    const png = await drawGreetingCard({
      title: 'Bienvenue',
      subtitle: 'sur le serveur Discord',
      footer: 'Carter Family',
      avatar: null,
      name: 'Tony',
      background: null,
      accent: '#D8B46A',
    });
    const meta = await sharp(png).metadata();
    expect(meta).toMatchObject({ format: 'png', width: 1000, height: 320 });
  });

  it('ignores an unreadable avatar', async () => {
    const png = await drawGreetingCard({
      title: 'Au revoir',
      subtitle: 'a quitté le serveur',
      footer: 'Carter Family',
      avatar: new Uint8Array([1, 2, 3]),
      name: '',
      background: null,
      accent: '#D8B46A',
    });
    expect((await sharp(png).metadata()).format).toBe('png');
  });
});
