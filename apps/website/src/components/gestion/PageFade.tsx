'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

/**
 * Conteneur des onglets, recréé à chaque vue : changer de catégorie (`?vue=`, `?type=`…) fait le
 * même fondu que changer d'onglet (le gabarit, lui, n'est recréé qu'au changement de chemin).
 */
export function PageFade({ children }: { children: ReactNode }) {
  const view = useSearchParams().toString();
  return (
    <div key={view} className="gestion-page flex flex-1 flex-col gap-5">
      {children}
    </div>
  );
}
