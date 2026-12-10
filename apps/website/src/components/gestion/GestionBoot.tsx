'use client';

import { useEffect, useRef } from 'react';

/** Clé de session : le chargement se joue à la première entrée dans la gestion après la connexion. */
export const BOOT_KEY = 'carter-gestion-boot';

const GLYPHS = '01▌▐▒░/\\#$%&@ABCDEF';
const LINES = [
  'Connexion au serveur de la famille',
  'Déchiffrement des registres',
  'Ouverture des coffres',
  'Synchronisation des membres',
];
const DURATION = 2400;
const BURST_MS = 350;
const FADE_MS = 450;

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Fait apparaître `text` dans `node` : des caractères aléatoires se résolvent de gauche à droite. */
function scramble(node: HTMLElement, text: string, duration: number, signal: { stopped: boolean }) {
  const start = performance.now();
  let last = 0;
  const step = (now: number) => {
    if (signal.stopped) return;
    const p = Math.min(1, (now - start) / duration);
    if (p < 1 && now - last < 60) return void requestAnimationFrame(step);
    last = now;
    const reveal = Math.floor(p * text.length);
    node.textContent = text
      .split('')
      .map((ch, i) =>
        i < reveal || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      )
      .join('');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Chargement « piratage » à l'entrée de la gestion (ADR 0012), repris de l'intro de la vitrine sans
 * ses photos : écran de vieille télé brouillé, titre décrypté, lignes de terminal et barre de
 * progression. À chaque connexion (la page de connexion le réarme, `RearmBoot`), puis plus jusqu'à la
 * suivante ; un clic ou une touche le passe. Le script de `app/layout.tsx`
 * le cache avant l'affichage quand il a déjà été vu ou que l'appareil demande moins d'animations.
 */
export function GestionBoot() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const linesRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if ('gBooted' in html.dataset || !root || !canvas || !context) return;
    sessionStorage.setItem(BOOT_KEY, '1');

    const signal = { stopped: false };
    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    let burstUntil = 0;
    let leaving = false;

    // Brouillage : neige, déchirures avec liseré rouge/cyan ; plus fort pendant le sursaut final.
    const resize = () => {
      canvas.width = Math.round(innerWidth / 1.5);
      canvas.height = Math.round(innerHeight / 1.5);
    };
    const frame = () => {
      if (signal.stopped) return;
      const { width, height } = canvas;
      const bursting = performance.now() < burstUntil;
      context.clearRect(0, 0, width, height);
      const tears = bursting ? Math.round(random(8, 14)) : Math.random() < 0.25 ? 2 : 0;
      for (let i = 0; i < tears; i += 1) {
        const y = random(0, height);
        const h = bursting ? random(6, 28) : random(2, 7);
        const shift = random(-1, 1) * (bursting ? random(20, 80) : random(6, 30));
        context.fillStyle = 'rgba(255,255,255,0.05)';
        context.fillRect(shift, y, width, h);
        context.fillStyle = 'rgba(255,40,60,0.4)';
        context.fillRect(shift - 4, y, width, 1);
        context.fillStyle = 'rgba(40,220,255,0.4)';
        context.fillRect(shift + 4, y + h - 1, width, 1);
      }
      for (let i = 0; i < (bursting ? 12 : 3); i += 1) {
        const y = random(0, height);
        for (let j = 0; j < width * 0.05; j += 1) {
          const shade = Math.random() * 255;
          context.fillStyle = `rgba(${shade},${shade},${shade},${random(0.15, 0.5)})`;
          context.fillRect(random(0, width), y, random(1, 3), 1);
        }
      }
      timers.push(window.setTimeout(frame, 40));
    };
    resize();
    frame();
    addEventListener('resize', resize);

    if (titleRef.current) scramble(titleRef.current, 'Carter Family', 900, signal);

    // Lignes de terminal, l'une après l'autre, puis « Accès autorisé ».
    const list = linesRef.current;
    LINES.forEach((text, i) => {
      later(250 + i * 450, () => {
        if (!list) return;
        const item = document.createElement('li');
        const label = document.createElement('span');
        const status = document.createElement('b');
        status.className = 'g-boot-ok';
        item.append('> ', label, status);
        list.append(item);
        scramble(label, text, 380, signal);
        later(420, () => (status.textContent = 'OK'));
      });
    });
    later(250 + LINES.length * 450, () => {
      if (!list) return;
      const item = document.createElement('li');
      item.className = 'g-boot-granted';
      list.append(item);
      scramble(item, 'Accès autorisé', 300, signal);
    });

    // Barre de progression par à-coups, comme un vrai chargement.
    const start = performance.now();
    const progress = (now: number) => {
      if (signal.stopped) return;
      const p = Math.min(1, (now - start) / DURATION);
      const shown = Math.round(Math.min(100, p * 100 + (p < 1 ? random(-4, 0) : 0)));
      if (barRef.current) barRef.current.style.transform = `scaleX(${shown / 100})`;
      if (percentRef.current) percentRef.current.textContent = `${Math.max(0, shown)} %`;
      if (p < 1) timers.push(window.setTimeout(() => progress(performance.now()), random(60, 160)));
    };
    progress(start);

    const leave = () => {
      if (leaving) return;
      leaving = true;
      burstUntil = performance.now() + BURST_MS;
      later(BURST_MS, () => root.classList.add('is-leaving'));
      later(BURST_MS + FADE_MS, () => {
        signal.stopped = true;
        html.dataset.gBooted = '';
      });
    };
    later(DURATION + 250, leave);
    addEventListener('keydown', leave);
    root.addEventListener('pointerdown', leave);

    return () => {
      signal.stopped = true;
      timers.forEach((id) => window.clearTimeout(id));
      removeEventListener('resize', resize);
      removeEventListener('keydown', leave);
      root.removeEventListener('pointerdown', leave);
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden className="g-boot">
      <canvas ref={canvasRef} className="glitch-canvas" />
      <div className="glitch-scanlines" />
      <div className="relative w-[min(30rem,86vw)] font-console">
        <p
          ref={titleRef}
          className="g-metal font-didone text-[clamp(2.4rem,7vw,3.6rem)] leading-none"
        >
          Carter Family
        </p>
        <p className="mt-3 text-[0.66rem] uppercase tracking-[0.32em] text-or">
          Système de gestion · accès sécurisé
        </p>
        <ol
          ref={linesRef}
          className="mt-8 grid min-h-[8.5rem] content-start gap-1.5 text-[0.78rem] text-mute"
        />
        <div className="mt-6 flex items-center gap-4">
          <span className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-white/10">
            <span ref={barRef} className="g-boot-bar" />
          </span>
          <span ref={percentRef} className="w-12 text-right text-[0.72rem] tabular-nums text-ink">
            0 %
          </span>
        </div>
        <p className="mt-10 text-[0.62rem] uppercase tracking-[0.22em] text-mute/60">
          Clique ou appuie sur une touche pour passer
        </p>
      </div>
    </div>
  );
}

/** Page de connexion : la prochaine entrée dans la gestion rejoue le chargement. */
export function RearmBoot() {
  useEffect(() => {
    sessionStorage.removeItem(BOOT_KEY);
    delete document.documentElement.dataset.gBooted;
  }, []);
  return null;
}
