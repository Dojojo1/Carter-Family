import { useId } from 'react';

const CX = 60;
const CY = 66;
const R = 38;

/** Feuilles d'une branche de laurier le long d'un arc (de 102° à 214°), en miroir pour la droite. */
function laurelLeaves(side: 1 | -1) {
  const leaves: { x: number; y: number; rotate: number; scale: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const deg = 102 + i * 12.5;
    const rad = (deg * Math.PI) / 180;
    const xLeft = CX + R * Math.cos(rad);
    const x = side === -1 ? xLeft : 2 * CX - xLeft;
    const y = CY + R * Math.sin(rad);
    const scale = 1 - i * 0.04;
    // À chaque nœud : une feuille vers l'extérieur, une vers l'intérieur.
    for (const [spread, size] of [
      [-30, 1],
      [28, 0.88],
    ] as const) {
      leaves.push({ x, y, rotate: side * (deg + spread), scale: scale * size });
    }
  }
  return leaves;
}

/** Blason de la famille : couronne, lauriers et monogramme « CF », en or métallique. */
export function Crest({ className = 'size-28' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const gold = `url(#${id}-gold)`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f6e4b0" />
          <stop offset="0.38" stopColor="#d6b066" />
          <stop offset="0.62" stopColor="#9c7636" />
          <stop offset="1" stopColor="#e0bf78" />
        </linearGradient>
      </defs>

      {/* Couronne, posée sur l'ouverture des lauriers */}
      <g fill={gold} transform="translate(0 5)">
        <path d="M41 31.5 38.5 15l9 7.5L54 10.5l6 9.5 6-9.5 6.5 12 9-7.5L79 31.5z" />
        <rect x="40.5" y="32.6" width="39" height="3.6" rx="1" />
        <circle cx="38.5" cy="13.6" r="2" />
        <circle cx="54" cy="9" r="2" />
        <circle cx="66" cy="9" r="2" />
        <circle cx="81.5" cy="13.6" r="2" />
        <path d="M59 2.5h2v3h3v2h-3v4h-2v-4h-3v-2h3z" />
      </g>
      <g fill="#120d08" opacity="0.55" transform="translate(0 5)">
        <circle cx="50" cy="34.4" r="0.9" />
        <circle cx="60" cy="34.4" r="1.1" />
        <circle cx="70" cy="34.4" r="0.9" />
      </g>

      {/* Lauriers */}
      {([-1, 1] as const).map((side) => (
        <g key={side} fill={gold}>
          <path
            d={
              side === -1
                ? 'M52.1 103.2 A38 38 0 0 1 28.5 44.75'
                : 'M67.9 103.2 A38 38 0 0 0 91.5 44.75'
            }
            fill="none"
            stroke={gold}
            strokeWidth="1.1"
          />
          {laurelLeaves(side).map((leaf, i) => (
            <path
              key={i}
              d="M0 0C3-2.8 3.1-8.4 0-12.6-3.1-8.4-3-2.8 0 0Z"
              transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
            />
          ))}
        </g>
      ))}
      {/* Tiges croisées sous le blason */}
      <path
        d="M53.5 107.5 66.5 101.5M66.5 107.5 53.5 101.5"
        stroke={gold}
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Monogramme */}
      <g
        fill={gold}
        fontFamily="var(--font-display)"
        fontWeight="600"
        textAnchor="middle"
        stroke="#0a0806"
        strokeWidth="0.6"
        paintOrder="stroke"
      >
        <text x="53" y="80" fontSize="46">
          C
        </text>
        <text x="66.5" y="85" fontSize="40">
          F
        </text>
      </g>
    </svg>
  );
}
