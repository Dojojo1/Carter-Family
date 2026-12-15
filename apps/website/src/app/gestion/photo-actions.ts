'use server';

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { isUniqueViolation } from '@/server/database-helpers';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { processPhoto, processPortrait, readPhotoFiles } from '@/server/photo-bank';
import { requireAccount, requireDatabase } from '@/server/session';

/** Banque de photos du site (ADR 0020) : vitrine et fond de la gestion. */

const WEBP = 'image/webp';

/** La vitrine et le fond de chaque page de la gestion piochent dans la banque. */
function refresh() {
  revalidatePath('/');
  revalidatePath('/gestion', 'layout');
}

async function requirePhotos() {
  await requireAccount('photos.manage');
  return requireDatabase();
}

const categoryName = text(40)
  .min(1, 'Nom du filtre obligatoire.')
  .refine(
    (name) => name.toLocaleLowerCase('fr') !== 'tous',
    '« Tous » est déjà le premier filtre.',
  );
const direction = z.enum(['up', 'down']);

/** Filtre choisi dans un formulaire : vide = aucun ; sinon il doit exister. */
async function readCategory(
  formData: FormData,
): Promise<{ categoryId: string | null } | { error: string }> {
  const value = field(formData, 'categoryId');
  if (value === '') return { categoryId: null };
  const id = idSchema.safeParse(value);
  const found =
    id.success && (await requireDatabase().galleryCategory.findUnique({ where: { id: id.data } }));
  return found ? { categoryId: found.id } : { error: 'Filtre introuvable.' };
}

async function addPhoto(bytes: Uint8Array, categoryId: string | null, inTunnel = false) {
  const { full, thumb } = await processPhoto(bytes);
  await requireDatabase().$transaction(async (tx) => {
    const image = await tx.image.create({ data: { mime: WEBP, data: full } });
    const small = await tx.image.create({ data: { mime: WEBP, data: thumb } });
    await tx.sitePhoto.create({
      data: { imageId: image.id, thumbId: small.id, categoryId, inTunnel },
    });
  });
}

// ───────── Photos ─────────

export async function uploadPhotos(_state: FormState, formData: FormData): Promise<FormState> {
  await requirePhotos();
  const category = await readCategory(formData);
  if ('error' in category) return category;
  const upload = await readPhotoFiles(formData, 'photos');
  if ('error' in upload) return upload;
  // envoyées depuis l'onglet Traversée : choisies d'emblée pour le tunnel
  const inTunnel = field(formData, 'tunnel') === '1';
  try {
    // Une à une : une capture 4K décodée prend plusieurs dizaines de Mo en mémoire.
    for (const bytes of upload.files) await addPhoto(bytes, category.categoryId, inTunnel);
  } catch {
    return { error: 'Une photo n’a pas pu être lue. Les précédentes sont ajoutées.' };
  } finally {
    refresh();
  }
  return { ok: true };
}

export async function setPhotoCategory(formData: FormData) {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const category = await readCategory(formData);
  if ('error' in category) return;
  await prisma.sitePhoto.update({ where: { id }, data: { categoryId: category.categoryId } });
  refresh();
}

const photoIds = z.array(idSchema).min(1, 'Coche au moins une photo.').max(500);

/** Photos cochées dans la banque, rangées dans le filtre de l'onglet (une photo a un seul filtre). */
export async function addToCategory(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const category = await readCategory(formData);
  if ('error' in category) return category;
  if (!category.categoryId) return { error: 'Filtre introuvable.' };
  const ids = photoIds.safeParse(formData.getAll('ids'));
  if (!ids.success) return { error: firstIssue(ids.error) };
  await prisma.sitePhoto.updateMany({
    where: { id: { in: ids.data } },
    data: { categoryId: category.categoryId },
  });
  refresh();
  return { ok: true };
}

/** Photos cochées dans la banque, choisies pour la traversée (elles gardent leur filtre). */
export async function addToTunnel(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const ids = photoIds.safeParse(formData.getAll('ids'));
  if (!ids.success) return { error: firstIssue(ids.error) };
  await prisma.sitePhoto.updateMany({ where: { id: { in: ids.data } }, data: { inTunnel: true } });
  refresh();
  return { ok: true };
}

export async function removeFromTunnel(formData: FormData) {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  await prisma.sitePhoto.updateMany({ where: { id }, data: { inTunnel: false } });
  refresh();
}

/** Supprimer les deux images efface la photo de la banque (suppression en cascade). */
export async function deletePhoto(formData: FormData) {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const photo = await prisma.sitePhoto.findUnique({ where: { id } });
  if (!photo) return;
  await prisma.image.deleteMany({ where: { id: { in: [photo.imageId, photo.thumbId] } } });
  refresh();
}

/**
 * Photos livrées avec le site (fonds de la gestion et captures de la vitrine), versées dans la
 * banque vide pour partir de l'existant. Les captures gardent les filtres de la galerie d'origine.
 */
const STARTER: { file: string; category?: string }[] = [
  ...['etoiles', 'convoi', 'neons', 'dos-rose', 'neige', 'trio', 'dos'].map((name) => ({
    file: `images/gestion/famille-${name}.webp`,
  })),
  ...(
    [
      undefined,
      'Souvenirs',
      'Événements',
      undefined,
      'Souvenirs',
      'Souvenirs',
      undefined,
      'Véhicules',
      'Véhicules',
      'Moments marquants',
      'Véhicules',
      'Moments marquants',
      'Événements',
      'Véhicules',
      undefined,
      'Événements',
    ] as const
  ).map((category, i) => ({
    file: `images/carter/g${String(i + 1).padStart(2, '0')}.webp`,
    ...(category ? { category } : {}),
  })),
];

export async function importStarterPhotos(): Promise<FormState> {
  const prisma = await requirePhotos();
  if ((await prisma.sitePhoto.count()) > 0) return { error: 'La banque contient déjà des photos.' };
  const categories = new Map(
    (await prisma.galleryCategory.findMany()).map((c) => [c.name, c.id] as const),
  );
  try {
    for (const { file, category } of STARTER) {
      const bytes = await readFile(path.join(process.cwd(), 'public', file));
      await addPhoto(bytes, (category && categories.get(category)) ?? null);
    }
  } catch {
    return { error: 'Une photo de départ est introuvable. Les autres sont ajoutées.' };
  } finally {
    refresh();
  }
  return { ok: true };
}

// ───────── Filtres de la galerie ─────────

export async function createCategory(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const name = categoryName.safeParse(field(formData, 'name'));
  if (!name.success) return { error: firstIssue(name.error) };
  const last = await prisma.galleryCategory.aggregate({ _max: { position: true } });
  try {
    await prisma.galleryCategory.create({
      data: { name: name.data, position: (last._max.position ?? -1) + 1 },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Ce filtre existe déjà.' };
    throw error;
  }
  refresh();
  return { ok: true };
}

export async function renameCategory(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const name = categoryName.safeParse(field(formData, 'name'));
  if (!name.success) return { error: firstIssue(name.error) };
  try {
    await prisma.galleryCategory.update({ where: { id }, data: { name: name.data } });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Ce filtre existe déjà.' };
    throw error;
  }
  refresh();
  return { ok: true };
}

/** Ses photos restent dans la banque, sans filtre (visibles sous « Tous »). */
export async function deleteCategory(formData: FormData) {
  const prisma = await requirePhotos();
  await prisma.galleryCategory.delete({ where: { id: idSchema.parse(field(formData, 'id')) } });
  refresh();
}

/** Échange avec le voisin puis renumérote, pour que l'ordre reste net. */
function moved<T extends { id: string }>(items: T[], id: string, dir: 'up' | 'down'): T[] {
  const from = items.findIndex((item) => item.id === id);
  const to = dir === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const out = [...items];
  [out[from], out[to]] = [out[to] as T, out[from] as T];
  return out;
}

export async function moveCategory(formData: FormData) {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const dir = direction.parse(field(formData, 'dir'));
  const list = await prisma.galleryCategory.findMany({
    orderBy: [{ position: 'asc' }, { name: 'asc' }],
    select: { id: true },
  });
  await prisma.$transaction(
    moved(list, id, dir).map((c, position) =>
      prisma.galleryCategory.update({ where: { id: c.id }, data: { position } }),
    ),
  );
  refresh();
}

// ───────── Portraits de « La famille » ─────────

const portraitFields = z.object({
  name: text(60).min(1, 'Nom obligatoire.'),
  role: text(80),
});

async function readPortraitPhoto(formData: FormData, required: boolean) {
  const file = formData.get('photo');
  if (!(file instanceof File) || file.size === 0)
    return required ? { error: 'Choisis une photo.' } : null;
  const upload = await readPhotoFiles(formData, 'photo');
  if ('error' in upload) return upload;
  const [bytes] = upload.files;
  if (!bytes) return { error: 'Choisis une photo.' };
  try {
    return { data: await processPortrait(bytes) };
  } catch {
    return { error: 'La photo n’a pas pu être lue.' };
  }
}

export async function createPortrait(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const parsed = portraitFields.safeParse({
    name: field(formData, 'name'),
    role: field(formData, 'role'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const photo = await readPortraitPhoto(formData, true);
  if (!photo || 'error' in photo) return photo ?? { error: 'Choisis une photo.' };
  const last = await prisma.portrait.aggregate({ _max: { position: true } });
  await prisma.$transaction(async (tx) => {
    const image = await tx.image.create({ data: { mime: WEBP, data: photo.data } });
    await tx.portrait.create({
      data: { ...parsed.data, imageId: image.id, position: (last._max.position ?? -1) + 1 },
    });
  });
  refresh();
  return { ok: true };
}

export async function updatePortrait(_state: FormState, formData: FormData): Promise<FormState> {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const parsed = portraitFields.safeParse({
    name: field(formData, 'name'),
    role: field(formData, 'role'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const photo = await readPortraitPhoto(formData, false);
  if (photo && 'error' in photo) return photo;
  const portrait = await prisma.portrait.findUnique({ where: { id } });
  if (!portrait) return { error: 'Portrait introuvable.' };
  await prisma.$transaction(async (tx) => {
    if (!photo) {
      await tx.portrait.update({ where: { id }, data: parsed.data });
      return;
    }
    const image = await tx.image.create({ data: { mime: WEBP, data: photo.data } });
    await tx.portrait.update({ where: { id }, data: { ...parsed.data, imageId: image.id } });
    await tx.image.delete({ where: { id: portrait.imageId } });
  });
  refresh();
  return { ok: true };
}

/** Supprimer l'image efface le portrait (suppression en cascade). */
export async function deletePortrait(formData: FormData) {
  const prisma = await requirePhotos();
  const portrait = await prisma.portrait.findUnique({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  if (!portrait) return;
  await prisma.image.delete({ where: { id: portrait.imageId } });
  refresh();
}

export async function movePortrait(formData: FormData) {
  const prisma = await requirePhotos();
  const id = idSchema.parse(field(formData, 'id'));
  const dir = direction.parse(field(formData, 'dir'));
  const list = await prisma.portrait.findMany({
    orderBy: [{ position: 'asc' }, { name: 'asc' }],
    select: { id: true },
  });
  await prisma.$transaction(
    moved(list, id, dir).map((p, position) =>
      prisma.portrait.update({ where: { id: p.id }, data: { position } }),
    ),
  );
  refresh();
}
