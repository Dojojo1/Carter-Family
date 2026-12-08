'use client';
import { useEffect, useRef, type ReactNode } from 'react';

const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Brouillage de vieille télé posé sur n'importe quel contenu : de brefs décrochages horizontaux
 * du contenu, de fines déchirures avec liseré rouge/cyan et des traînées de neige.
 * Coupé si l'utilisateur demande moins de mouvement.
 */
export function TvInterference({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const content = contentRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!content || !canvas || !context) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timer = 0;
    let joltUntil = 0;

    const resize = () => {
      canvas.width = Math.round(window.innerWidth / 1.5);
      canvas.height = Math.round(window.innerHeight / 1.5);
    };

    const line = (y: number, x: number, color: string) => {
      context.fillStyle = color;
      context.fillRect(x, y, canvas.width, 1);
    };

    const frame = () => {
      const { width, height } = canvas;
      const now = performance.now();
      context.clearRect(0, 0, width, height);

      // Décrochage bref de toute l'image (comme un signal qui saute)
      if (now > joltUntil && Math.random() < 0.02) {
        joltUntil = now + random(60, 160);
        content.style.transform = `translate(${random(-1.2, 1.2)}%, ${random(-0.6, 0.6)}%)`;
      } else if (now > joltUntil) {
        content.style.transform = '';
      }

      // Fines déchirures : bande sombre avec liseré rouge/cyan
      const tears = Math.random() < 0.2 ? Math.round(random(1, 3)) : Math.round(random(0, 1));
      for (let i = 0; i < tears; i += 1) {
        const y = random(0, height);
        const h = random(2, 8);
        const shift = random(-1, 1) * random(6, 30);
        context.fillStyle = 'rgba(8,8,8,0.45)';
        context.fillRect(shift, y, width, h);
        line(y, shift - 4, 'rgba(255,40,60,0.3)');
        line(y + h - 1, shift + 4, 'rgba(40,220,255,0.3)');
      }

      // Traînées de neige
      for (let i = 0; i < 2; i += 1) {
        const y = random(0, height);
        for (let j = 0; j < width * 0.05; j += 1) {
          const shade = Math.random() * 255;
          context.fillStyle = `rgba(${shade},${shade},${shade},${random(0.2, 0.6)})`;
          context.fillRect(random(0, width), y, random(1, 3), 1);
        }
      }

      timer = window.setTimeout(frame, 40);
    };

    resize();
    frame();
    window.addEventListener('resize', resize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', resize);
      content.style.transform = '';
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div ref={contentRef} className="absolute inset-0">
        {children}
      </div>
      <canvas ref={canvasRef} aria-hidden className="glitch-canvas pointer-events-none" />
      <div aria-hidden className="glitch-scanlines pointer-events-none" />
    </div>
  );
}
