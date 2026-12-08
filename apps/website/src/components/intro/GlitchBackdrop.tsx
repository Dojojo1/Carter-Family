'use client';
/* eslint-disable @next/next/no-img-element -- fond décoratif, l'image est aussi la source du canvas */
import { useEffect, useRef } from 'react';

const BURST_MS = 450;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const SRC = `${BASE}/images/carter/intro-collage.webp`;

const BASE_FILTER = 'blur(5px) brightness(0.42) saturate(0.7) contrast(1.1)';
const SHARP_FILTER = 'blur(0.5px) brightness(0.9) saturate(0.6) contrast(1.5)';

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Dessine l'image en mode « cover » sur un canvas hors écran, avec un filtre. */
function renderLayer(image: HTMLImageElement, width: number, height: number, filter: string) {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const context = layer.getContext('2d');
  if (!context) return layer;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * 1.08;
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  context.filter = filter;
  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
  return layer;
}

/**
 * Fond de la page d'entrée : collage de la famille, flouté, en permanence brouillé comme un écran
 * de vieille télé qui perd le signal (déchirures horizontales, neige, sauts de synchro).
 * Sans animation si l'utilisateur demande moins de mouvement.
 * `burst` : sursaut du signal bref et fort (au clic sur « Entrer »).
 */
export function GlitchBackdrop({ burst = false }: { burst?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstUntil = useRef(0);

  useEffect(() => {
    if (burst) burstUntil.current = performance.now() + BURST_MS;
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timer = 0;
    let stopped = false;
    let base: HTMLCanvasElement | null = null;
    let sharp: HTMLCanvasElement | null = null;
    const image = new Image();

    const resize = () => {
      if (image.naturalWidth === 0) return;
      // Résolution réduite : effet plus « pixelisé » et moins coûteux.
      const width = Math.round(window.innerWidth / 1.5);
      const height = Math.round(window.innerHeight / 1.5);
      canvas.width = width;
      canvas.height = height;
      base = renderLayer(image, width, height, BASE_FILTER);
      sharp = renderLayer(image, width, height, SHARP_FILTER);
    };

    let jumpUntil = 0;
    let jumpOffset = 0;

    /** Bande horizontale décalée (ligne de signal qui décroche), avec léger liseré rouge/cyan. */
    const tear = (
      source: HTMLCanvasElement,
      y: number,
      h: number,
      shift: number,
      fringe: number,
    ) => {
      const { width } = canvas;
      context.drawImage(source, 0, y, width, h, shift, y, width, h);
      if (fringe > 0) {
        context.globalCompositeOperation = 'screen';
        context.globalAlpha = fringe;
        context.drawImage(source, 0, y, width, h, shift - 4, y, width, h);
        context.fillStyle = 'rgba(255,40,60,0.5)';
        context.fillRect(shift - 4, y, width, 1);
        context.fillStyle = 'rgba(40,220,255,0.5)';
        context.fillRect(shift + 4, y + h - 1, width, 1);
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = 1;
      }
    };

    /** Neige d'une vieille télé, sur une zone. */
    const snow = (y: number, h: number, density: number) => {
      const { width } = canvas;
      for (let i = 0; i < width * h * density; i += 1) {
        const shade = Math.random() * 255;
        context.fillStyle = `rgba(${shade},${shade},${shade},${random(0.2, 0.6)})`;
        context.fillRect(random(0, width), y + random(0, h), random(1, 3), 1);
      }
    };

    const frame = () => {
      if (stopped) return;
      const { width, height } = canvas;
      const now = performance.now();
      context.clearRect(0, 0, width, height);
      if (base && sharp) {
        // Saut de synchro verticale, de temps en temps : toute l'image décroche d'un coup
        if (
          now > jumpUntil &&
          (Math.random() < 0.008 || now < burstUntil.current - BURST_MS + 50)
        ) {
          jumpUntil = now + random(80, 220);
          jumpOffset = random(-0.05, 0.05) * height;
        }
        if (now < jumpUntil) {
          context.drawImage(base, 0, jumpOffset);
          context.drawImage(base, 0, jumpOffset + (jumpOffset > 0 ? -height : height));
          context.fillStyle = 'rgba(0,0,0,0.9)';
          context.fillRect(0, jumpOffset > 0 ? jumpOffset - 3 : height + jumpOffset, width, 6);
        }

        // Déchirures horizontales : quelques lignes du signal qui glissent, avec liseré
        const bursting = now < burstUntil.current;
        const tears = bursting
          ? Math.round(random(8, 14))
          : Math.random() < 0.2
            ? Math.round(random(1, 3))
            : Math.round(random(0, 1));
        for (let i = 0; i < tears; i += 1) {
          const h = bursting ? random(6, 30) : random(2, 8);
          const shift = random(-1, 1) * (bursting ? random(20, 80) : random(6, 30));
          tear(sharp, random(0, height), h, shift, bursting ? 0.5 : 0.2);
        }

        // Fines lignes de neige qui traversent tout l'écran
        for (let i = 0; i < (bursting ? 10 : 2); i += 1) snow(random(0, height), 1, 0.05);
      }
      timer = window.setTimeout(frame, 40);
    };

    image.addEventListener('load', () => {
      if (stopped) return;
      resize();
      frame();
    });
    image.src = SRC;
    window.addEventListener('resize', resize);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <img src={SRC} alt="" className="glitch-base" draggable={false} />
      <canvas ref={canvasRef} className="glitch-canvas" />
      <div className="glitch-scanlines" />
    </div>
  );
}
