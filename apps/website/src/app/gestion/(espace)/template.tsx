import type { ReactNode } from 'react';
import { PageFade } from '@/components/gestion/PageFade';

/**
 * Recréé à chaque changement d'onglet (contrairement au layout) : la page arrive en fondu au lieu
 * de remplacer la précédente d'un coup. `PageFade` refait le fondu au changement de catégorie.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return <PageFade>{children}</PageFade>;
}
