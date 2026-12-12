import type { ReactNode } from 'react';

/**
 * Recréé à chaque changement d'onglet (contrairement au layout) : la page arrive en fondu au lieu
 * de remplacer la précédente d'un coup.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return <div className="gestion-page flex flex-1 flex-col gap-5">{children}</div>;
}
