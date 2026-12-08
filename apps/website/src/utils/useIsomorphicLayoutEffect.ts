import { useEffect, useLayoutEffect } from 'react';

/** `useLayoutEffect` côté navigateur (avant le premier affichage), `useEffect` lors du rendu serveur. */
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;
