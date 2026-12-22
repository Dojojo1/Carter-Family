import 'server-only';
import sharp from 'sharp';
import { getDatabase } from './database';
import { sniffImage } from './images';
import { shuffle } from './random';
import { imageUrl } from '@/utils/image-url';

/** Banque de photos partagée par la vitrine et le fond de la gestion (ADR 0020). */

/** Captures 4K en PNG : jusqu'à 20 Mo par photo, recompressées ensuite en WebP. */
export const MAX_PHOTO_MB = 20;
const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024;
/** Photos envoyées d'un coup : la limite des actions serveur (25 Mo) borne aussi le total. */
export const MAX_PHOTOS_PER_UPLOAD = 12;
/**
 * Photos d'une fournée de la fenêtre d'ajout, envoyées une par une : 20 captures d'une dizaine de
 * Mo, c'est une à trois minutes avec une connexion courante.
 */
export const MAX_PHOTOS_PER_BATCH = 20;

type ProcessedPhoto = { full: Uint8Array<ArrayBuffer>; thumb: Uint8Array<ArrayBuffer> };

const asBytes = (buffer: Buffer) => new Uint8Array(buffer) as Uint8Array<ArrayBuffer>;

/**
 * Pleine taille (3840 px au plus, sans agrandir) et vignette 4:5 pour la traversée et la galerie,
 * en WebP. Les métadonnées (lieu, appareil) disparaissent : sharp ne les recopie pas.
 */
export async function processPhoto(bytes: Uint8Array): Promise<ProcessedPhoto> {
  const source = sharp(bytes, { limitInputPixels: 80_000_000 }).rotate();
  const [full, thumb] = await Promise.all([
    source
      .clone()
      .resize({ width: 3840, height: 3840, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer(),
    source
      .clone()
      .resize({ width: 960, height: 1200, fit: 'cover', position: 'attention' })
      .webp({ quality: 78 })
      .toBuffer(),
  ]);
  return { full: asBytes(full), thumb: asBytes(thumb) };
}

/** Portrait de la vitrine : 4:5, 1200 px de large au plus. */
export async function processPortrait(bytes: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const out = await sharp(bytes, { limitInputPixels: 80_000_000 })
    .rotate()
    .resize({ width: 1200, height: 1500, fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toBuffer();
  return asBytes(out);
}

/** Fichiers image d'un formulaire, vérifiés à leurs premiers octets. */
export async function readPhotoFiles(
  formData: FormData,
  name: string,
): Promise<{ files: Uint8Array[] } | { error: string }> {
  const files = formData.getAll(name).filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: 'Choisis au moins une photo.' };
  if (files.length > MAX_PHOTOS_PER_UPLOAD)
    return { error: `${MAX_PHOTOS_PER_UPLOAD} photos au plus à la fois.` };
  const out: Uint8Array[] = [];
  for (const file of files) {
    if (file.size > MAX_PHOTO_BYTES) return { error: `${file.name} : 20 Mo au plus.` };
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!sniffImage(bytes)) return { error: `${file.name} : PNG, JPEG ou WebP seulement.` };
    out.push(bytes);
  }
  return { files: out };
}

/** Photos livrées avec le site : le fond de la gestion tant que la banque est vide. */
const DEFAULT_BACKDROPS = ['etoiles', 'convoi', 'neons', 'dos-rose', 'neige', 'trio', 'dos'].map(
  (name) => `/images/gestion/famille-${name}.webp`,
);

/** Fonds de la gestion, mélangés : les photos de la banque, sinon celles livrées avec le site. */
export async function backdropPhotos(): Promise<string[]> {
  const prisma = getDatabase()?.prisma;
  const photos = prisma
    ? await prisma.sitePhoto
        .findMany({ select: { imageId: true } })
        .catch(() => [] as { imageId: string }[])
    : [];
  return shuffle(photos.length > 0 ? photos.map((p) => imageUrl(p.imageId)) : DEFAULT_BACKDROPS);
}
