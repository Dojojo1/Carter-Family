'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const GLYPHS = '01▌▐▒░/\\#$%&@ABCDEF';
/** Délai entre deux changements de caractères (ms) : plus grand = défilement plus lent. */
const GLYPH_INTERVAL = 110;

/** Texte « décrypté » : des caractères aléatoires se résolvent de gauche à droite. */
export function Decode({
  text,
  active,
  delay = 0,
  duration = 1100,
}: {
  text: string;
  active: boolean;
  delay?: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const [out, setOut] = useState(text);
  const raf = useRef(0);

  useEffect(() => {
    if (!active || reduce) return;
    let timer = 0;
    const run = () => {
      const start = performance.now();
      let last = -Infinity;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        if (p < 1 && now - last < GLYPH_INTERVAL) {
          raf.current = requestAnimationFrame(step);
          return;
        }
        last = now;
        const reveal = Math.floor(p * text.length);
        setOut(
          text
            .split('')
            .map((ch, i) =>
              i < reveal || ch === ' ' || ch === '•'
                ? ch
                : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            )
            .join(''),
        );
        if (p < 1) raf.current = requestAnimationFrame(step);
        else setOut(text);
      };
      raf.current = requestAnimationFrame(step);
    };
    timer = window.setTimeout(run, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf.current);
    };
  }, [active, reduce, text, delay, duration]);

  return (
    <>
      <span aria-hidden>{out}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}
