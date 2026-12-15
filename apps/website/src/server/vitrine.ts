import 'server-only';
import type { ArchiveItem, Photo, VitrineContent } from '@/config/types';
import { getVitrineContent } from '@/lib/vitrine';
import { getDatabase } from './database';
import { imageUrl } from '@/utils/image-url';
import { deal, shuffle } from './random';

/** Formats de la mosaïque des archives, repris dans cet ordre (les autres vignettes sont carrées). */
const ARCHIVE_LAYOUTS: ArchiveItem['layout'][] = [
  'large',
  undefined,
  'tall',
  'wide',
  undefined,
  undefined,
  'tall',
  'wide',
  undefined,
  undefined,
  'large',
  undefined,
];
/** Au-delà, la galerie devient trop longue à faire défiler. */
const MAX_ARCHIVES = 24;
const ALT = 'Photo de la Carter Family';

/**
 * Contenu de la vitrine, photos tirées au hasard dans la banque à chaque visite (ADR 0020).
 * Banque vide ou base injoignable : le contenu d'origine, pour que la vitrine reste en ligne.
 */
export async function getLiveVitrineContent(): Promise<VitrineContent> {
  const base = getVitrineContent();
  const prisma = getDatabase()?.prisma;
  if (!prisma) return base;
  try {
    const [photos, categories, portraits] = await Promise.all([
      prisma.sitePhoto.findMany({
        select: {
          id: true,
          imageId: true,
          thumbId: true,
          inTunnel: true,
          category: { select: { name: true } },
        },
      }),
      prisma.galleryCategory.findMany({
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
        select: { name: true, photos: { select: { id: true }, take: 1 } },
      }),
      prisma.portrait.findMany({
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
        select: { name: true, role: true, imageId: true },
      }),
    ]);

    const members =
      portraits.length > 0
        ? portraits.map((p) => ({
            name: p.name,
            role: p.role,
            photo: { src: imageUrl(p.imageId), alt: `Portrait de ${p.name}`, focus: '50% 15%' },
          }))
        : base.members;
    if (photos.length === 0) return { ...base, members };

    const toPhoto = (p: (typeof photos)[number]): Photo => ({
      src: imageUrl(p.imageId),
      thumb: imageUrl(p.thumbId),
      alt: ALT,
      focus: '50% 45%',
    });
    const slots = deal(photos, 25).map(toPhoto);
    const take = (n: number) => slots.splice(0, n);
    const [hero] = take(1) as [Photo];
    // traversée : les photos choisies dans la gestion, sinon le tirage dans toute la banque
    const chosen = photos.filter((p) => p.inTunnel);
    const tunnel = chosen.length > 0 ? shuffle(chosen).slice(0, 12).map(toPhoto) : take(12);
    const story = take(3);
    const values = take(3);
    const [main, detail] = take(2) as [Photo, Photo];
    const activities = take(4);

    return {
      ...base,
      members,
      cover: { ...base.cover, hero },
      tunnel,
      story: {
        ...base.story,
        chapters: base.story.chapters.map((c, i) => ({ ...c, photo: story[i] ?? c.photo })),
      },
      values: base.values.map((v, i) => ({ ...v, photo: values[i] ?? v.photo })),
      heritage: { ...base.heritage, photos: { main, detail } },
      activities: base.activities.map((a, i) => ({ ...a, photo: activities[i] ?? a.photo })),
      archiveFilters: ['Tous', ...categories.filter((c) => c.photos.length > 0).map((c) => c.name)],
      archives: shuffle(photos)
        .slice(0, MAX_ARCHIVES)
        .map((p, i) => ({
          id: p.id,
          category: p.category?.name ?? null,
          caption: p.category?.name ?? 'Archive',
          photo: toPhoto(p),
          layout: ARCHIVE_LAYOUTS[i % ARCHIVE_LAYOUTS.length],
        })),
    };
  } catch (error) {
    console.error('Vitrine: photo bank unavailable', error instanceof Error ? error.message : '');
    return base;
  }
}
