/** Blason de la famille : couronne, lauriers et initiale, au trait or. */
export function Crest({ className = 'size-16' }: { className?: string }) {
  const leaves = [0, 1, 2, 3, 4, 5];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className} fill="none">
      {/* Couronne */}
      <path
        d="M24 9.5 26.5 4l3 3.6L32 2.5l2.5 5.1L37.5 4 40 9.5z"
        fill="currentColor"
        opacity="0.9"
      />
      {/* Cercle */}
      <circle cx="32" cy="34" r="17" stroke="currentColor" strokeWidth="1.4" />
      {/* Lauriers */}
      {leaves.map((i) => {
        const angle = 62 + i * 19;
        return (
          <g key={i}>
            <ellipse
              cx="32"
              cy="34"
              rx="1.6"
              ry="4"
              fill="currentColor"
              opacity="0.75"
              transform={`rotate(${angle} 32 34) translate(0 -22) rotate(-30 32 34)`}
            />
            <ellipse
              cx="32"
              cy="34"
              rx="1.6"
              ry="4"
              fill="currentColor"
              opacity="0.75"
              transform={`rotate(${-angle} 32 34) translate(0 -22) rotate(30 32 34)`}
            />
          </g>
        );
      })}
      {/* Initiale */}
      <text
        x="32"
        y="41.5"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontSize="21"
        fill="currentColor"
      >
        C
      </text>
    </svg>
  );
}
