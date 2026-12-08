import type { Brand, Photo } from './types';

/**
 * ─────────────────────────────────────────────────────────────
 *  RESSOURCES VISUELLES — emplacements à remplacer
 * ─────────────────────────────────────────────────────────────
 *  Les images actuelles sont les captures de la famille fournies (dossier public/images/carter/),
 *  étalonnées pour la direction artistique (rouges ramenés vers un bordeaux profond).
 *
 *  Remplacer une photo :
 *    1. déposer le fichier dans public/images/ (ex. public/images/carter/g01.webp)
 *    2. ici : photo: own("/images/membres/01.jpg", "Texte alternatif", "50% 20%")
 *  Une URL hébergée fonctionne aussi. Pour `next/image`, voir DESIGN.md.
 */

/** Photo officielle : fichier de `/public`, image importée ou URL hébergée. */
export const own = (src: string, alt: string, focus = '50% 50%'): Photo => ({ src, alt, focus });

/** Même photo, autre point de cadrage. */
export const refocus = (photo: Photo, focus: string): Photo => ({ ...photo, focus });

/** Préfixe de déploiement (GitHub Pages dans un sous-dossier). Vide partout ailleurs. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const url = (path: string) => `${BASE}${path}`;

/** Capture de la bibliothèque : `gNN.webp` (plein format) + `tNN.webp` (vignette 4:5 pour la traversée). */
const cap = (n: number, alt: string, focus = '50% 50%'): Photo => {
  const id = String(n).padStart(2, '0');
  return {
    src: url(`/images/carter/g${id}.webp`),
    thumb: url(`/images/carter/t${id}.webp`),
    alt,
    focus,
  };
};

/* ───────── Identité ───────── */
export const brand: Brand = {
  name: 'Carter Family',
  /** Chemin du logo officiel (SVG ou PNG transparent). `null` = signature typographique. */
  logo: null,
  motto: 'Loyauté • Respect • Honneur',
  tagline: 'La Famille Avant Tout',
};

/* ───────── Bibliothèque de captures (16) ───────── */
export const gallery = {
  g01: cap(1, 'Trois membres alignés devant leurs véhicules noirs', '50% 40%'),
  g02: cap(2, "Trois membres dans la pénombre d'un parking", '50% 40%'),
  g03: cap(3, 'Trois membres, mains levées, devant un mur de béton', '50% 40%'),
  g04: cap(4, 'Trois membres sur fond de lumières floues', '45% 40%'),
  g05: cap(5, 'Trois membres de nuit, véhicules phares allumés', '50% 40%'),
  g06: cap(6, "Trois membres dans l'ombre, phares allumés", '50% 40%'),
  g07: cap(7, 'Trois membres dans la pénombre', '50% 40%'),
  g08: cap(8, 'Trois membres devant des phares dans la nuit', '50% 40%'),
  g09: cap(9, 'Trois membres devant un mur rouge sombre', '50% 40%'),
  g10: cap(10, 'Trois membres, un bras levé, devant leurs véhicules', '50% 40%'),
  g11: cap(11, 'Trois membres sur le bitume, véhicules en arrière-plan', '50% 50%'),
  g12: cap(12, 'Plan rapproché, armes levées', '70% 40%'),
  g13: cap(13, 'Trois membres devant un mur rouge, phares allumés', '50% 40%'),
  g14: cap(14, 'Deux membres, plan rapproché', '50% 35%'),
  g15: cap(15, 'Deux membres, plan rapproché, lumière rouge', '50% 35%'),
  g16: cap(16, 'Trois membres sous une lumière rouge', '50% 40%'),
};

/** Portraits individuels recadrés dans les captures. Noms et rôles à renseigner dans content.ts. */
export const memberPhotos: Photo[] = [
  own(
    url('/images/carter/m1.webp'),
    "Portrait d'un membre, casquette et lunettes rondes",
    '50% 0%',
  ),
  own(url('/images/carter/m2.webp'), "Portrait d'un membre, masque et lunettes rondes", '50% 4%'),
  own(url('/images/carter/m3.webp'), "Portrait d'un membre, chapeau et foulard", '50% 0%'),
];

/* ───────── Couvertures ───────── */
export const cover = {
  /** Fond de la page d'entrée (non utilisé par l'entrée actuelle, sans photographie). */
  entrance: refocus(gallery.g04, '50% 50%'),
  /** Fond de l'accueil : la traversée se dissout sur cette image. */
  hero: refocus(gallery.g11, '50% 45%'),
};

/* ───────── Gestion ─────────
 * Photos d'en-tête, fondues dans le haut de chaque page, choisies selon le sujet de la page.
 */
export const managementBanners = {
  /** Tableau de bord : le bureau du patron. */
  bureau: own(
    url('/images/gestion/bureau.webp'),
    'Bureau de la famille, blason Carter Family au mur',
    '50% 10%',
  ),
  /** Membres : la salle du conseil. */
  conseil: own(
    url('/images/gestion/conseil.webp'),
    'Salle du conseil, blason Carter Family au mur',
    '50% 8%',
  ),
  /** Le hall d'entrée (carte « Comptes » du tableau de bord). */
  hall: own(
    url('/images/gestion/hall.webp'),
    "Hall d'entrée, blason Carter Family au-dessus de l'accueil",
    '50% 22%',
  ),
  /** Le conseil des Accès : le coffre. */
  coffre: own(
    url('/images/gestion/coffre.webp'),
    'Bureau du coffre, blason Carter Family au mur',
    '50% 10%',
  ),
} satisfies Record<string, Photo>;

/** Logo officiel de la gestion (blason, nom, « Système de gestion », filet) et filet seul, fonds transparents. */
export const brandArt = {
  logo: url('/images/gestion/logo.webp'),
  divider: url('/images/gestion/filet.webp'),
  /** Fond de la barre latérale : nature morte (whisky, cigare, couronne, sceau) calée en bas. */
  sidebar: url('/images/gestion/barre-laterale.webp'),
};

/* ───────── Traversée d'entrée ─────────
 * Photographies traversées après le clic sur « Entrer », dans l'ordre de passage :
 * 10 emplacements au plus (7 sur mobile). Alternance de plans larges et rapprochés.
 */
export const tunnel: Photo[] = [
  gallery.g13,
  gallery.g04,
  gallery.g09,
  gallery.g16,
  gallery.g12,
  gallery.g03,
  gallery.g14,
  gallery.g01,
  gallery.g15,
  gallery.g10,
  gallery.g02,
  gallery.g05,
];
