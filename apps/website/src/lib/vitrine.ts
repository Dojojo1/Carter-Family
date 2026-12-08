import type { VitrineContent } from '@/config/types';
import { brand, cover, tunnel } from '@/config/assets';
import {
  activities,
  archiveFilters,
  archives,
  heritage,
  members,
  sections,
  story,
  values,
} from '@/config/content';

/**
 * Accès aux contenus de la vitrine, appelé côté serveur par `src/app/page.tsx`.
 * Aujourd'hui : contenus locaux (`src/config`). Plus tard : un appel à l'API ou à la
 * base de données, sans rien changer aux composants (les données restent sérialisables).
 */
export function getVitrineContent(): VitrineContent {
  return {
    brand,
    sections,
    cover,
    story,
    values,
    members,
    heritage,
    activities,
    archiveFilters,
    archives,
    tunnel,
  };
}
