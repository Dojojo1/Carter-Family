import path from 'node:path';
import sharp from 'sharp';

// Carte d'arrivée ou de départ (ADR 0035) : photo de la famille en fond, avatar rond, gros titre.
// Dessinée par le site avec ses propres polices, livrées dans `public/fonts` (rien à installer).

const WIDTH = 1000;
const HEIGHT = 320;
const RADIUS = 28;
const AVATAR = 220;
const AVATAR_X = 54;
const TEXT_X = AVATAR_X + AVATAR + 48;

const fontFile = (name: string) => path.join(process.cwd(), 'public', 'fonts', name);
const TITLE_FONT = { file: fontFile('bodoni-moda.ttf'), family: 'Bodoni Moda' };
const TEXT_FONT = { file: fontFile('inter-tight.ttf'), family: 'Inter Tight' };

export interface GreetingCardInput {
  /** « Bienvenue » ou « Au revoir ». */
  title: string;
  /** Ligne sous le titre (« sur le serveur Discord »). */
  subtitle: string;
  /** Petite ligne dorée en bas (« Carter Family »). */
  footer: string;
  /** Avatar de la personne (PNG, JPEG ou WebP) ; sans lui, un rond avec son initiale. */
  avatar: Uint8Array | null;
  name: string;
  /** Photo de fond ; sans elle, un dégradé. */
  background: Uint8Array | null;
  /** Couleur des messages (#RRGGBB), reprise dans le dégradé et le liseré. */
  accent: string;
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function renderText(
  text: string,
  font: { file: string; family: string },
  weight: string,
  size: number,
  color: string,
) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${escape(text)}</span>`,
      font: `${font.family} ${weight} ${size}`,
      fontfile: font.file,
      rgba: true,
      dpi: 72,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

/** Une ligne de texte en PNG transparent : trop longue, elle rapetisse pour tenir dans `maxWidth`. */
async function textLine(
  text: string,
  font: { file: string; family: string },
  weight: string,
  size: number,
  color: string,
  maxWidth: number,
) {
  let current = size;
  let { data, info } = await renderText(text, font, weight, current, color);
  // deux essais suffisent : la largeur suit presque exactement la taille de la police
  for (let tries = 0; tries < 2 && info.width > maxWidth; tries += 1) {
    current = Math.max(10, Math.floor((current * maxWidth) / info.width) - 1);
    ({ data, info } = await renderText(text, font, weight, current, color));
  }
  if (info.width > maxWidth)
    data = await sharp(data)
      .extract({ left: 0, top: 0, width: maxWidth, height: info.height })
      .toBuffer();
  return { input: data, width: Math.min(info.width, maxWidth), height: info.height };
}

async function backgroundLayer(input: GreetingCardInput) {
  const shade = Buffer.from(
    `<svg width="${WIDTH}" height="${HEIGHT}"><defs><linearGradient id="g" x1="0" x2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0.82"/>
      <stop offset="0.55" stop-color="#000" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${input.accent}" stop-opacity="0.45"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const base = input.background
    ? sharp(input.background, { limitInputPixels: 80_000_000 })
        .rotate()
        .resize(WIDTH, HEIGHT, { fit: 'cover' })
    : sharp({
        create: { width: WIDTH, height: HEIGHT, channels: 4, background: '#141215' },
      });
  return base
    .composite([{ input: shade }])
    .png()
    .toBuffer();
}

async function avatarLayer(input: GreetingCardInput) {
  const circle = Buffer.from(
    `<svg width="${AVATAR}" height="${AVATAR}"><circle cx="${AVATAR / 2}" cy="${AVATAR / 2}" r="${AVATAR / 2}"/></svg>`,
  );
  let face: Buffer;
  try {
    if (!input.avatar) throw new Error('no avatar');
    face = await sharp(input.avatar).resize(AVATAR, AVATAR, { fit: 'cover' }).png().toBuffer();
  } catch {
    // avatar absent ou illisible : l'initiale sur fond sombre
    const initial = await textLine(
      (input.name.trim()[0] ?? '?').toUpperCase(),
      TITLE_FONT,
      'Bold',
      110,
      input.accent,
      AVATAR,
    );
    face = await sharp({
      create: { width: AVATAR, height: AVATAR, channels: 4, background: '#1d1a1f' },
    })
      .composite([
        {
          input: initial.input,
          left: Math.round((AVATAR - initial.width) / 2),
          top: Math.round((AVATAR - initial.height) / 2),
        },
      ])
      .png()
      .toBuffer();
  }
  return sharp(face)
    .composite([{ input: circle, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/** La carte en PNG, prête à joindre au message Discord. */
export async function drawGreetingCard(input: GreetingCardInput): Promise<Buffer> {
  const maxText = WIDTH - TEXT_X - 40;
  const [background, avatar, title, subtitle, footer] = await Promise.all([
    backgroundLayer(input),
    avatarLayer(input),
    textLine(input.title, TITLE_FONT, 'Bold', 92, '#ffffff', maxText),
    textLine(input.subtitle, TEXT_FONT, 'Medium', 34, '#ece6dc', maxText),
    textLine(input.footer, TEXT_FONT, 'SemiBold', 26, input.accent, maxText),
  ]);
  const ring = Buffer.from(
    `<svg width="${AVATAR + 16}" height="${AVATAR + 16}"><circle cx="${AVATAR / 2 + 8}" cy="${AVATAR / 2 + 8}" r="${AVATAR / 2 + 5}" fill="none" stroke="${input.accent}" stroke-width="5"/></svg>`,
  );
  const top = Math.round((HEIGHT - AVATAR) / 2);
  const blockHeight = title.height + subtitle.height + footer.height + 20;
  const textTop = Math.round((HEIGHT - blockHeight) / 2);
  const mask = Buffer.from(
    `<svg width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" rx="${RADIUS}" ry="${RADIUS}"/></svg>`,
  );
  return sharp(background)
    .composite([
      { input: ring, left: AVATAR_X - 8, top: top - 8 },
      { input: avatar, left: AVATAR_X, top },
      { input: title.input, left: TEXT_X, top: textTop },
      { input: subtitle.input, left: TEXT_X + 4, top: textTop + title.height + 6 },
      {
        input: footer.input,
        left: TEXT_X + 4,
        top: textTop + title.height + subtitle.height + 20,
      },
      { input: mask, blend: 'dest-in' },
    ])
    .png()
    .toBuffer();
}
