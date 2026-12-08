/**
 * ─────────────────────────────────────────────────────────────
 *  CONTENUS ÉDITORIAUX — point unique de remplacement des textes
 * ─────────────────────────────────────────────────────────────
 *  ⚠ Les textes marqués PROVISOIRE sont des textes d'ambiance, sans fait
 *  historique. Aucun membre, événement ni date n'est inventé.
 */
import type {
  Activity,
  ArchiveCategory,
  ArchiveFilter,
  ArchiveItem,
  HeritageContent,
  Member,
  Photo,
  Pillar,
  SectionMeta,
  StoryContent,
} from './types';
import { gallery, memberPhotos, refocus } from './assets';

export const sections: SectionMeta[] = [
  { id: 'accueil', n: '01', label: 'Accueil' },
  { id: 'histoire', n: '02', label: 'Notre histoire' },
  { id: 'valeurs', n: '03', label: 'Nos valeurs' },
  { id: 'famille', n: '04', label: 'La famille' },
  { id: 'heritage', n: '05', label: 'Notre héritage' },
  { id: 'activites', n: '06', label: 'Nos activités' },
  { id: 'archives', n: '07', label: 'Les archives' },
  { id: 'prive', n: '08', label: 'Espace privé' },
];

/* ───────── Notre histoire (PROVISOIRE) ───────── */
export const story: StoryContent = {
  intro: "Le récit de la Carter Family, tel qu'on le confie à ceux qui ont mérité de l'entendre.",
  chapters: [
    {
      n: 'I',
      title: 'Les origines',
      text: "Une famille ne naît pas d'un nom, mais d'une promesse : celle de rester debout les uns pour les autres. Les premières pierres se posent dans la discrétion, loin des regards, avec patience.",
      photo: gallery.g01,
    },
    {
      n: 'II',
      title: "L'évolution",
      text: "Les années ont élargi le cercle sans en diluer l'esprit. Chaque arrivée est un choix, chaque présence une responsabilité. La famille a grandi comme grandissent les choses qui durent : lentement, et avec exigence.",
      photo: gallery.g04,
    },
    {
      n: 'III',
      title: "L'identité",
      text: "Élégance, retenue, parole tenue. La Carter Family ne cherche pas à se faire remarquer : elle se fait respecter. Son identité tient dans une manière d'être ensemble, reconnaissable entre mille.",
      photo: gallery.g08,
    },
  ],
};

/* ───────── Nos valeurs (PROVISOIRE) ───────── */
export const values: Pillar[] = [
  {
    n: 'I',
    title: 'Loyauté',
    text: "Tenir sa parole, rester aux côtés des siens quand tout vacille. La loyauté n'est pas un mot : c'est une constance.",
    photo: gallery.g14,
  },
  {
    n: 'II',
    title: 'Respect',
    text: "Envers la famille, envers ceux qui nous entourent, envers l'ombre comme la lumière. Le respect se donne avant de se réclamer.",
    photo: gallery.g06,
  },
  {
    n: 'III',
    title: 'Honneur',
    text: "Agir de façon à pouvoir se regarder en face. L'honneur est ce qu'on laisse derrière soi quand le reste s'efface.",
    photo: gallery.g09,
  },
];

/* ───────── La famille : emplacements à renseigner (name, role, photo) ───────── */
export const members: Member[] = memberPhotos.map((photo, i) => ({
  name: `Membre ${String(i + 1).padStart(2, '0')}`,
  role: 'Responsabilité à renseigner',
  photo,
}));

/* ───────── Notre héritage (PROVISOIRE) ───────── */
export const heritage: HeritageContent = {
  title: "Ce que l'on transmet vaut plus que ce que l'on possède",
  text: "Un nom se porte longtemps après ceux qui l'ont fait naître. L'héritage Carter n'est pas un souvenir que l'on conserve : c'est un geste que l'on reproduit, de génération en génération.",
  quote: 'On ne choisit pas son nom. On choisit la manière de le porter.',
  photos: { main: refocus(gallery.g15, '78% 45%'), detail: refocus(gallery.g12, '78% 35%') },
  pillars: [
    {
      title: 'Transmission',
      text: 'Les anciens guident, les nouveaux apprennent. Chaque savoir passe de main en main.',
    },
    {
      title: 'Traditions',
      text: 'Des rendez-vous qui reviennent, des gestes simples qui rassemblent.',
    },
    {
      title: 'Identité',
      text: 'Un nom porté avec tenue, une signature discrète que chacun reconnaît.',
    },
  ],
};

/* ───────── Nos activités (intitulés génériques, à valider) ───────── */
export const activities: Activity[] = [
  {
    n: '01',
    title: 'Représentation',
    text: 'La présence de la famille lors des rencontres et des événements publics de la ville.',
    photo: gallery.g02,
  },
  {
    n: '02',
    title: 'Réceptions & soirées',
    text: "Des rendez-vous choisis, où l'élégance prime sur l'éclat.",
    photo: gallery.g05,
  },
  {
    n: '03',
    title: 'Automobile',
    text: 'Une passion partagée pour les belles mécaniques et les routes de nuit.',
    photo: gallery.g10,
  },
  {
    n: '04',
    title: 'Résidences & patrimoine',
    text: "Les lieux que la famille entretient, et qu'elle transmet à son tour.",
    photo: gallery.g03,
  },
];

/* ───────── Les archives ───────── */
export const archiveFilters: ArchiveFilter[] = [
  'Tous',
  'Souvenirs',
  'Événements',
  'Véhicules',
  'Moments marquants',
];

type ArchiveSeed = { category: ArchiveCategory; photo: Photo; layout?: ArchiveItem['layout'] };

const archiveSeeds: ArchiveSeed[] = [
  { category: 'Véhicules', photo: gallery.g11, layout: 'large' },
  { category: 'Souvenirs', photo: gallery.g06 },
  { category: 'Moments marquants', photo: gallery.g12, layout: 'tall' },
  { category: 'Événements', photo: gallery.g13, layout: 'wide' },
  { category: 'Véhicules', photo: gallery.g08 },
  { category: 'Souvenirs', photo: gallery.g02 },
  { category: 'Moments marquants', photo: gallery.g10, layout: 'tall' },
  { category: 'Véhicules', photo: gallery.g09, layout: 'wide' },
  { category: 'Événements', photo: gallery.g16 },
  { category: 'Souvenirs', photo: gallery.g05 },
  { category: 'Véhicules', photo: gallery.g14, layout: 'large' },
  { category: 'Événements', photo: gallery.g03 },
];

export const archives: ArchiveItem[] = archiveSeeds.map((seed, i) => ({
  id: `archive-${String(i + 1).padStart(2, '0')}`,
  caption: `Archive ${String(i + 1).padStart(2, '0')} — légende à renseigner`,
  ...seed,
}));
