'use client';

import { Fragment, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/utils/cn';

// Uniquement des caractères dessinés par les polices du site : un bloc ou une trame (« ▌ », « ░ »)
// viendrait d'une police de secours, bien plus large et plus haute que les lettres.
const UPPER = 'ABCDEFHKLNPRSTXZ0123456789#%&';
const LOWER = 'abcdeghknopqrsuvxz0123456789';
const NARROW = 'iltjr1/';
/** Délai entre deux changements de caractères (ms) : plus grand = défilement plus lent. */
const GLYPH_INTERVAL = 110;

function randomGlyph(ch: string) {
  const set = /[iltjrf'’.,]/.test(ch) ? NARROW : ch === ch.toLowerCase() ? LOWER : UPPER;
  return set.charAt(Math.floor(Math.random() * set.length));
}

const isFixed = (ch: string) => ch === ' ' || ch === '•';

/**
 * Texte « décrypté » : brouillé dès l'activation, il se résout de gauche à droite.
 * Chaque lettre garde sa place : le caractère aléatoire est posé par-dessus la vraie lettre,
 * rendue invisible, donc la ligne ne bouge jamais.
 */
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
  /** Caractère affiché par-dessus chaque lettre ; vide = vraie lettre. */
  const [glyphs, setGlyphs] = useState<string[]>([]);

  useEffect(() => {
    if (!active || reduce) return;
    const start = performance.now() + delay;
    const tick = () => {
      const p = Math.max(0, Math.min(1, (performance.now() - start) / duration));
      const revealed = Math.floor(p * text.length);
      setGlyphs(
        p === 1
          ? []
          : text.split('').map((ch, i) => (i < revealed || isFixed(ch) ? '' : randomGlyph(ch))),
      );
      if (p === 1) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, GLYPH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [active, reduce, text, delay, duration]);

  const words = text.split(' ');
  return (
    <>
      <span aria-hidden>
        {words.map((word, w) => {
          const offset = words.slice(0, w).join(' ').length + (w > 0 ? 1 : 0);
          return (
            <Fragment key={w}>
              {w > 0 && ' '}
              <span className="inline-block whitespace-nowrap">
                {word.split('').map((ch, i) => {
                  const glyph = glyphs[offset + i];
                  return (
                    <span key={i} className="relative inline-block">
                      <span className={cn(glyph && 'opacity-0')}>{ch}</span>
                      {glyph && (
                        <span className="absolute left-1/2 top-0 -translate-x-1/2">{glyph}</span>
                      )}
                    </span>
                  );
                })}
              </span>
            </Fragment>
          );
        })}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
