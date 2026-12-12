import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

const R = 170;
const CIRCUMFERENCE = 2 * Math.PI * R;
/** Une graduation par tranche de trois heures ; les plus longues marquent le début de chaque jour. */
const TICKS = Array.from({ length: 56 }, (_, i) => {
  const angle = (i / 56) * 2 * Math.PI - Math.PI / 2;
  const major = i % 8 === 0;
  const inner = major ? 152 : 158;
  return {
    major,
    x1: 200 + Math.cos(angle) * inner,
    y1: 200 + Math.sin(angle) * inner,
    x2: 200 + Math.cos(angle) * 164,
    y2: 200 + Math.sin(angle) * 164,
  };
});

/**
 * Cadran de la semaine (ADR 0012, côté « console ») : l'arc doré avance du lundi au dimanche minuit,
 * le chiffre au centre est le nombre d'actions notées.
 */
export function WeekRing({
  progress,
  value,
  label,
  children,
  small = false,
}: {
  /** Part de la semaine écoulée, de 0 à 1. */
  progress: number;
  value: ReactNode;
  label: string;
  children?: ReactNode;
  /** Cadran réduit (accueil). */
  small?: boolean;
}) {
  const done = Math.min(1, Math.max(0, progress)) * CIRCUMFERENCE;
  return (
    <div
      className={cn(
        'relative aspect-square shrink-0',
        small ? 'w-[14.375rem]' : 'w-[16.25rem] sm:w-[17.5rem]',
      )}
    >
      <svg viewBox="0 0 400 400" aria-hidden className="size-full overflow-visible">
        <defs>
          <linearGradient id="g-ring-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0bf" />
            <stop offset=".45" stopColor="#d8b46a" />
            <stop offset=".6" stopColor="#c99d48" />
            <stop offset="1" stopColor="#f7e4a6" />
          </linearGradient>
        </defs>
        {TICKS.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? 'rgba(255,240,200,.7)' : 'rgba(255,240,200,.24)'}
            strokeWidth={t.major ? 1.5 : 1}
          />
        ))}
        <circle
          cx="200"
          cy="200"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth="2"
        />
        <circle
          className="g-ring-progress"
          cx="200"
          cy="200"
          r={R}
          fill="none"
          stroke="url(#g-ring-gold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          transform="rotate(-90 200 200)"
          strokeDasharray={`${done} ${CIRCUMFERENCE}`}
          style={{ ['--g-ring-len' as string]: CIRCUMFERENCE }}
        />
        <circle
          className="g-ring-core"
          cx="200"
          cy="200"
          r={R}
          fill="none"
          stroke="#fff3d0"
          strokeWidth="1.3"
          strokeLinecap="round"
          transform="rotate(-90 200 200)"
          strokeDasharray={`${done} ${CIRCUMFERENCE}`}
          style={{ ['--g-ring-len' as string]: CIRCUMFERENCE }}
        />
        {/* Style « Tron » : étincelle qui parcourt l'arc. */}
        <circle
          className="g-ring-spark"
          cx="200"
          cy="200"
          r={R}
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          transform="rotate(-90 200 200)"
          strokeDasharray={`14 ${CIRCUMFERENCE}`}
          style={{ ['--g-ring-done' as string]: Math.max(0, done - 14) }}
        />
        <circle
          cx="200"
          cy="200"
          r="140"
          fill="none"
          stroke="rgba(255,255,255,.1)"
          strokeDasharray="1 7"
        />
        <g className="g-ring-spin">
          <circle
            cx="200"
            cy="200"
            r="186"
            fill="none"
            stroke="rgba(246,217,142,.55)"
            strokeDasharray="40 260 12 300"
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="font-console text-[0.62rem] uppercase tracking-[0.22em] text-mute">{label}</p>
        <p
          className={cn(
            'g-gold mb-1 mt-2 font-didone leading-none tracking-[-0.02em] drop-shadow-[0_0_1.25rem_rgba(240,200,120,0.6)]',
            small ? 'text-[3rem]' : 'text-[3.6rem] sm:text-[4.2rem]',
          )}
        >
          {value}
        </p>
        {children}
      </div>
    </div>
  );
}
