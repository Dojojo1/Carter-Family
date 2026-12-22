import 'server-only';
import { revalidatePath } from 'next/cache';

/**
 * Mises à jour en direct (ADR 0025) : un numéro augmenté à chaque changement, que les pages
 * ouvertes demandent toutes les 5 s. Gardé sur `globalThis` : le serveur peut charger ce module
 * plusieurs fois (une copie par route), le numéro doit rester le même pour toutes.
 */
const live = globalThis as typeof globalThis & {
  carterLiveVersion?: number;
  carterPresence?: Map<string, number>;
};

export const liveVersion = () => (live.carterLiveVersion ??= Date.now());

/** Une donnée de la gestion a changé : les pages ouvertes se mettront à jour, chez tout le monde. */
export function changed(path = '/gestion', type?: 'layout' | 'page') {
  live.carterLiveVersion = liveVersion() + 1;
  revalidatePath(path, type);
}

/**
 * Présence (ADR 0031) : chaque page ouverte demande le numéro toutes les 5 s ; le compte qui le
 * demande est noté avec l'heure. En ligne : vu dans les 20 dernières secondes. Rien en base.
 */
const ONLINE_MS = 20_000;
const presence = () => (live.carterPresence ??= new Map());

export function markSeen(accountId: string) {
  presence().set(accountId, Date.now());
}

export function onlineAccountIds(): string[] {
  const since = Date.now() - ONLINE_MS;
  const seen = presence();
  for (const [id, at] of seen) if (at < since) seen.delete(id);
  return [...seen.keys()];
}
