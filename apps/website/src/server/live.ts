import 'server-only';
import { revalidatePath } from 'next/cache';

/**
 * Mises à jour en direct (ADR 0025) : un numéro augmenté à chaque changement, que les pages
 * ouvertes demandent toutes les 5 s. Gardé sur `globalThis` : le serveur peut charger ce module
 * plusieurs fois (une copie par route), le numéro doit rester le même pour toutes.
 */
const live = globalThis as typeof globalThis & { carterLiveVersion?: number };

export const liveVersion = () => (live.carterLiveVersion ??= Date.now());

/** Une donnée de la gestion a changé : les pages ouvertes se mettront à jour, chez tout le monde. */
export function changed(path = '/gestion', type?: 'layout' | 'page') {
  live.carterLiveVersion = liveVersion() + 1;
  revalidatePath(path, type);
}
