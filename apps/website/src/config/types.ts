/**
 * Types de contenus de la vitrine.
 * Ce sont des données sérialisables : elles peuvent être préparées côté serveur
 * (composant serveur Next.js) puis transmises aux composants client.
 */

export type Photo = {
  /** Chemin de l'image : fichier de `/public`, image importée, ou URL distante. */
  src: string;
  /** Version allégée au format 4:5, utilisée par la traversée d'entrée (facultative). */
  thumb?: string;
  /** Texte alternatif (accessibilité). */
  alt: string;
  /** Cadrage CSS (`object-position`), ex. "50% 20%" pour un visage. */
  focus?: string;
};

export type Brand = {
  name: string;
  /** Logo officiel : chemin du fichier. Tant qu'il vaut `null`, la signature typographique est utilisée. */
  logo: string | null;
  motto: string;
  tagline: string;
};

export type SectionMeta = { id: string; n: string; label: string };

export type Chapter = { n: string; title: string; text: string; photo: Photo };
export type StoryContent = { intro: string; chapters: Chapter[] };

export type Pillar = { n: string; title: string; text: string; photo: Photo };

export type Member = { name: string; role: string; photo: Photo };

export type HeritageContent = {
  title: string;
  text: string;
  quote: string;
  photos: { main: Photo; detail: Photo };
  pillars: { title: string; text: string }[];
};

export type Activity = { n: string; title: string; text: string; photo: Photo };

/** Filtres de la galerie : réglables depuis la gestion (ADR 0020). « Tous » est toujours en tête. */
export type ArchiveFilter = string;

export type ArchiveItem = {
  id: string;
  /** Filtre de la photo ; null : visible sous « Tous » seulement. */
  category: string | null;
  caption: string;
  photo: Photo;
  /** Format dans la mosaïque (les autres vignettes sont carrées). */
  layout?: 'wide' | 'tall' | 'large' | undefined;
};

export type VitrineContent = {
  brand: Brand;
  sections: SectionMeta[];
  cover: { entrance: Photo; hero: Photo };
  story: StoryContent;
  values: Pillar[];
  members: Member[];
  heritage: HeritageContent;
  activities: Activity[];
  archiveFilters: ArchiveFilter[];
  archives: ArchiveItem[];
  /** Photographies traversées après le clic sur « Entrer » (10 au plus, 7 sur mobile). */
  tunnel: Photo[];
};
