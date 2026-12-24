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

/**
 * Écritures spéciales copiées depuis un générateur (𝔞, 𝖆, 𝓪) : ce sont des symboles, pas une police.
 * La carte les remet en lettres normales et les dessine avec une police qui leur ressemble.
 */
const STYLE_FONTS = {
  fraktur: { file: fontFile('unifraktur-maguntia.ttf'), family: 'UnifrakturMaguntia', weight: '' },
  boldFraktur: { file: fontFile('unifraktur-cook.ttf'), family: 'UnifrakturCook', weight: 'Bold' },
  script: { file: fontFile('great-vibes.ttf'), family: 'Great Vibes', weight: '' },
} as const;
type LetterStyle = keyof typeof STYLE_FONTS;

// blocs « lettres mathématiques » ; les majuscules manquantes sont rangées ailleurs (ℭ, ℬ…)
const STYLE_RANGES: [LetterStyle, number, number][] = [
  ['fraktur', 0x1d504, 0x1d537],
  ['boldFraktur', 0x1d56c, 0x1d59f],
  ['script', 0x1d49c, 0x1d503],
];
const STYLE_EXTRAS: Record<number, LetterStyle> = Object.fromEntries([
  ...[0x212d, 0x210c, 0x2111, 0x211c, 0x2128].map((c) => [c, 'fraktur']),
  ...[0x212c, 0x2130, 0x2131, 0x210b, 0x2110, 0x2112, 0x2133, 0x211b, 0x212f, 0x210a, 0x2134].map(
    (c) => [c, 'script'],
  ),
]) as Record<number, LetterStyle>;

/** Écriture spéciale dominante d'une ligne (au moins la moitié des lettres), sinon null. */
export function letterStyle(text: string): LetterStyle | null {
  const counts = new Map<LetterStyle, number>();
  let letters = 0;
  for (const char of text) {
    const code = char.codePointAt(0)!;
    const style =
      STYLE_EXTRAS[code] ?? STYLE_RANGES.find(([, from, to]) => code >= from && code <= to)?.[0];
    if (style) counts.set(style, (counts.get(style) ?? 0) + 1);
    if (style || /\p{L}/u.test(char)) letters += 1;
  }
  const [best] = [...counts].sort((a, b) => b[1] - a[1]);
  return best && best[1] * 2 >= letters ? best[0] : null;
}

export interface GreetingCardInput {
  /** Petite ligne au-dessus du titre (« Ho ! Un nouveau membre ! »). */
  kicker: string;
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

/**
 * Texte que les polices de la carte savent dessiner : les écritures spéciales (𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊, 𝐠𝐫𝐚𝐬)
 * redeviennent des lettres normales ; émojis et autres alphabets sont retirés.
 */
export function drawableText(text: string): string {
  return (
    text
      .normalize('NFKC')
      .replace(/\p{Extended_Pictographic}|\u200d|\ufe0e|\ufe0f/gu, '')
      .replace(/[\u30fb\uff65]/g, '·')
      .replace(/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      // séparateur laissé seul au bord par un émoji retiré (« 🚪・un membre… »)
      .replace(/^[·•|\s-]+|[·•|\s-]+$/g, '')
  );
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function renderText(
  text: string,
  font: { file: string; family: string },
  weight: string,
  size: number,
  color: string,
  wrapWidth?: number,
) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${escape(text)}</span>`,
      font: [font.family, weight, size].filter(Boolean).join(' '),
      fontfile: font.file,
      rgba: true,
      dpi: 72,
      ...(wrapWidth ? { width: wrapWidth, wrap: 'word' as const } : {}),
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

/** Texte sur deux lignes au plus, coupé entre les mots : plus long, il rapetisse. */
async function textBlock(
  text: string,
  font: { file: string; family: string },
  weight: string,
  size: number,
  color: string,
  maxWidth: number,
) {
  const maxHeight = Math.round(size * 2.6);
  let current = size;
  let { data, info } = await renderText(text, font, weight, current, color, maxWidth);
  for (let tries = 0; tries < 3 && info.height > maxHeight; tries += 1) {
    current = Math.max(12, Math.floor(current * Math.sqrt(maxHeight / info.height)));
    ({ data, info } = await renderText(text, font, weight, current, color, maxWidth));
  }
  return { input: data, width: info.width, height: info.height };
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
      (drawableText(input.name)[0] ?? '?').toUpperCase(),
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
  // lignes du haut vers le bas, avec l'écart au-dessus de chacune ; une ligne vide est sautée
  const specs = [
    { text: input.kicker, font: TEXT_FONT, weight: 'Medium', size: 28, color: '#ece6dc', gap: 0 },
    { text: input.title, font: TITLE_FONT, weight: 'Bold', size: 92, color: '#ffffff', gap: 2 },
    {
      text: input.subtitle,
      font: TEXT_FONT,
      weight: 'Medium',
      size: 30,
      color: '#ece6dc',
      gap: 6,
      wrap: true,
    },
    {
      text: input.footer,
      font: TEXT_FONT,
      weight: 'SemiBold',
      size: 26,
      color: input.accent,
      gap: 14,
    },
  ]
    .map((line, index) => {
      const style = letterStyle(line.text);
      const styled = style ? STYLE_FONTS[style] : null;
      return {
        ...line,
        text: drawableText(line.text),
        font: styled ?? line.font,
        weight: styled ? styled.weight : line.weight,
        isTitle: index === 1,
      };
    })
    .filter((line) => line.text);
  const [background, avatar, ...lines] = await Promise.all([
    backgroundLayer(input),
    avatarLayer(input),
    ...specs.map((l) =>
      ('wrap' in l ? textBlock : textLine)(l.text, l.font, l.weight, l.size, l.color, maxText),
    ),
  ]);
  const ring = Buffer.from(
    `<svg width="${AVATAR + 16}" height="${AVATAR + 16}"><circle cx="${AVATAR / 2 + 8}" cy="${AVATAR / 2 + 8}" r="${AVATAR / 2 + 5}" fill="none" stroke="${input.accent}" stroke-width="5"/></svg>`,
  );
  const top = Math.round((HEIGHT - AVATAR) / 2);
  const blockHeight = lines.reduce(
    (sum, line, i) => sum + line.height + (i ? specs[i]!.gap : 0),
    0,
  );
  let y = Math.max(8, Math.round((HEIGHT - blockHeight) / 2));
  const placed = lines.map((line, i) => {
    if (i) y += specs[i]!.gap;
    // le grand titre a son propre retrait optique ; les petites lignes s'alignent sur sa lettre
    const at = {
      input: line.input,
      left: TEXT_X + (specs[i]!.isTitle ? 0 : 4),
      top: y,
    };
    y += line.height;
    return at;
  });
  const mask = Buffer.from(
    `<svg width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" rx="${RADIUS}" ry="${RADIUS}"/></svg>`,
  );
  return sharp(background)
    .composite([
      { input: ring, left: AVATAR_X - 8, top: top - 8 },
      { input: avatar, left: AVATAR_X, top },
      ...placed,
      { input: mask, blend: 'dest-in' },
    ])
    .png()
    .toBuffer();
}
