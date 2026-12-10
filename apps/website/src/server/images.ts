/** Formats d'image acceptés, reconnus à leurs premiers octets (jamais au nom ni au type annoncé). */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function sniffImage(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  const at = (i: number) => bytes[i];
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return 'image/png';
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length > 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export type ImageUpload =
  { mime: string; bytes: Uint8Array<ArrayBuffer> } | { error: string } | null;

/** Lit un fichier image d'un formulaire : null si aucun fichier, sinon l'image vérifiée ou l'erreur. */
export async function readImageUpload(formData: FormData, name: string): Promise<ImageUpload> {
  const file = formData.get(name);
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) return { error: 'Image trop lourde (10 Mo au plus).' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return { error: 'Format non pris en charge (PNG, JPEG ou WebP).' };
  return { mime, bytes };
}
