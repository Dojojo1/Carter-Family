'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const EVERY_MS = 5000;

/**
 * Mises à jour en direct (ADR 0025) : toutes les 5 s, demande le numéro de version des données ;
 * s'il a changé, la page se met à jour en silence (les formulaires en cours restent tels quels).
 * Rien n'est demandé quand l'onglet est caché ; au retour, la vérification part tout de suite.
 */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    let known: string | null = null;
    let busy = false;
    const check = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch('/api/live', { cache: 'no-store' });
        if (response.ok) {
          const version = await response.text();
          if (known !== null && version !== known) router.refresh();
          known = version;
        }
      } catch {
        // hors ligne ou site redémarré : on réessaie au prochain tour
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(check, EVERY_MS);
    document.addEventListener('visibilitychange', check);
    void check();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [router]);
  return null;
}
