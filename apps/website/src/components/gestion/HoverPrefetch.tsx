'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

/** Temps de survol avant de préparer la page : un simple passage du curseur ne coûte rien. */
const HOVER_DELAY_MS = 60;
/** Durée de vie d'une page préparée, la même que staleTimes.static de next.config. */
const FRESH_MS = 30_000;

/** Numéro de version des données (ADR 0025), null si le site ne répond pas. */
async function dataVersion(): Promise<string | null> {
  try {
    const response = await fetch('/api/live', { cache: 'no-store' });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

/** Lien interne de la gestion, ouvert dans l'onglet (pas une image, un fichier ou un autre site). */
function gestionLink(target: EventTarget | null): HTMLAnchorElement | null {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || link.target || link.hasAttribute('download') || link.dataset.zoom !== undefined)
    return null;
  const url = new URL(link.href, location.href);
  return url.origin === location.origin && url.pathname.startsWith('/gestion') ? link : null;
}

/**
 * Prépare la page d'un lien dès qu'on le survole (ou le touche) : le clic arrive en général
 * 200 à 300 ms plus tard, à peu près le temps du serveur, et la page s'affiche sans squelette.
 * Les liens ne préparent d'eux-mêmes que le squelette (pages dynamiques). Si les données ont
 * changé entre la préparation et l'arrivée, la page se met à jour aussitôt. Monté une fois.
 */
export function HoverPrefetch() {
  const router = useRouter();
  const query = useSearchParams().toString();
  const here = usePathname() + (query ? `?${query}` : '');
  /** Pages préparées : quand, et avec quelle version des données. */
  const prepared = useRef(new Map<string, { at: number; version: Promise<string | null> }>());

  // Arrivée sur une page préparée : données changées depuis, on la redemande.
  useEffect(() => {
    const entry = prepared.current.get(here);
    if (!entry || Date.now() - entry.at >= FRESH_MS) return;
    let live = true;
    void Promise.all([entry.version, dataVersion()]).then(([before, now]) => {
      if (live && before !== null && now !== null && before !== now) router.refresh();
    });
    return () => {
      live = false;
    };
  }, [here, router]);

  useEffect(() => {
    const done = prepared.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prefetch = (link: HTMLAnchorElement) => {
      const url = new URL(link.href, location.href);
      const href = url.pathname + url.search;
      if (href === location.pathname + location.search) return;
      const last = done.get(href);
      if (last && Date.now() - last.at < FRESH_MS) return;
      done.set(href, { at: Date.now(), version: dataVersion() });
      router.prefetch(href, { kind: 'full' });
    };
    const onOver = (e: PointerEvent) => {
      clearTimeout(timer);
      const link = gestionLink(e.target);
      if (link) timer = setTimeout(() => prefetch(link), HOVER_DELAY_MS);
    };
    const onIntent = (e: Event) => {
      const link = gestionLink(e.target);
      if (link) prefetch(link);
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('touchstart', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('touchstart', onIntent);
      document.removeEventListener('focusin', onIntent);
    };
  }, [router]);
  return null;
}
