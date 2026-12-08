'use client';
/* eslint-disable @next/next/no-img-element -- images déjà en WebP, fondu et repli gérés ici ; next/image casserait l’animation 3D */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';

type Props = {
  photos: string[]; // URLs de vos images (10 emplacements au plus, 7 sur mobile)
  onDone: () => void; // appelé à la fin (ou au clic sur "Passer")
  duration?: number; // secondes, 4.4 par défaut
  /** Joue la traversée complète même si le système demande de réduire les animations (choix explicite du visiteur). */
  force?: boolean;
};

const CAM_TRAVEL = 2800;
// Sur écran étroit (portrait), vmin = largeur : on écarte et agrandit un peu les cadres. Mettre 1 pour désactiver.
const MOBILE_SPREAD = 1.35;
const MOBILE_QUERY = '(max-width: 700px)';
const subscribeMobile = (onChange: () => void) => {
  const query = matchMedia(MOBILE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const readMobile = () => matchMedia(MOBILE_QUERY).matches;
const readMobileOnServer = () => false;

// x/y en vmin, z en px, ry/rz en degrés, w = largeur en vmin
const FALLBACK_LAYOUT = { x: 0, y: 0, z: -1000, ry: 0, rz: 0, w: 30 };
const LAYOUT = [
  { x: -26, y: -8, z: -2600, ry: 28, rz: -4, w: 34 },
  { x: 24, y: 10, z: -2300, ry: -26, rz: 3, w: 30 },
  { x: -6, y: -22, z: -1900, ry: 12, rz: 6, w: 26 },
  { x: 30, y: -14, z: -1500, ry: -34, rz: -5, w: 32 },
  { x: -32, y: 14, z: -1200, ry: 30, rz: 4, w: 30 },
  { x: 8, y: 18, z: -850, ry: -14, rz: -3, w: 28 },
  { x: -22, y: -16, z: -500, ry: 24, rz: 7, w: 30 },
  { x: 28, y: 6, z: -200, ry: -30, rz: -6, w: 34 },
  { x: -34, y: 4, z: 150, ry: 36, rz: 2, w: 28 },
  { x: 14, y: -20, z: 400, ry: -22, rz: 5, w: 30 },
  // Deux photos supplémentaires sur le côté gauche
  { x: -40, y: -6, z: -1700, ry: 42, rz: -3, w: 30 },
  { x: -38, y: 20, z: -350, ry: 36, rz: 5, w: 28 },
];

/** Photos qui reçoivent l'effet « piratage » : seulement certaines, réparties dans le tunnel. */
const HACKED = new Set([1, 3, 5, 7, 10]);
// Cadre de suivi sur le sujet (en % de la photo) : x, y, largeur, hauteur.
const TARGETS: readonly [
  { x: number; y: number; w: number; h: number },
  ...{ x: number; y: number; w: number; h: number }[],
] = [
  { x: 33, y: 14, w: 34, h: 26 },
  { x: 38, y: 18, w: 30, h: 24 },
  { x: 30, y: 12, w: 36, h: 28 },
  { x: 36, y: 16, w: 32, h: 25 },
  { x: 34, y: 20, w: 33, h: 24 },
  { x: 31, y: 15, w: 35, h: 27 },
  { x: 37, y: 13, w: 31, h: 26 },
  { x: 32, y: 17, w: 34, h: 25 },
  { x: 35, y: 19, w: 32, h: 24 },
  { x: 33, y: 14, w: 33, h: 27 },
];
// Étiquettes techniques éparpillées (en % de la photo) et leur vocabulaire.
const SPOTS = [
  { x: 58, y: 8 },
  { x: 4, y: 30 },
  { x: 62, y: 46 },
  { x: 8, y: 60 },
  { x: 56, y: 76 },
  { x: 24, y: 90 },
];
const CODES = [
  'FIREWALL',
  'BREACH',
  'PAYLOAD',
  'SHADOW',
  'ROOTKIT',
  'SNIFFER',
  'TRACE',
  'PORT',
  'DECRYPT',
  'UPLINK',
];
// Enchaînement des états pendant le passage dans la zone de verrouillage (deux variantes alternées).
const SEQUENCES = [
  ['hud', 'ascii', 'thermal', 'cyan', 'negative', 'hud'],
  ['hud', 'cyan', 'ascii', 'negative', 'thermal', 'hud'],
] as const;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const rand = (n: number) => {
  const r = Math.sin(n * 12.9898) * 43758.5453;
  return r - Math.floor(r);
};

/**
 * Effet « piratage » inspiré de la vidéo de référence : la caméra verrouille le sujet (réticule, cadre de suivi,
 * étiquettes de code) pendant que l'image bascule d'un état à l'autre — rendu en caractères, fausses couleurs
 * thermiques, duo-ton cyan, négatif — avec des bandes qui glissent et un décalage des couleurs par à-coups brefs.
 * `calm` : sans bascules ni glitch (réduire les animations), seul le HUD reste ; `lite` : sans calques fantômes (mobile).
 */
function HackOverlay({
  i,
  src,
  z,
  cam,
  calm,
  lite,
}: {
  i: number;
  src: string;
  z: number;
  cam: MotionValue<number>;
  calm: boolean;
  lite: boolean;
}) {
  const t = TARGETS[i % TARGETS.length] ?? TARGETS[0];
  const seq = SEQUENCES[i % 2] ?? SEQUENCES[0];
  const ascii = src.replace(/\/t(\d+)\.webp$/, '/a$1.webp');
  const hasAscii = ascii !== src;

  // 0 → 1 → 0 quand la photo traverse la zone de « verrouillage »
  const focus = useTransform(cam, (c) => clamp01(1 - Math.abs(z + c + 420) / 520));
  const hud = useTransform(focus, [0, 0.12, 1], [0, 1, 1]);
  const lock = useTransform(focus, [0.5, 0.65], [0, 1]);
  const box = useTransform(focus, [0, 1], [1.35, 1]);
  const ring = useTransform(focus, [0.3, 0.8], [0, 1]);
  const scan = useTransform(cam, (c) => `${clamp01((z + c + 900) / 900) * 100}%`);
  const lines = useTransform(focus, (f) => f * 0.5);

  // État courant (index dans la séquence), -1 hors de la zone.
  const phase = useTransform(cam, (c) => {
    const d = z + c;
    return d < -940 || d > 100 ? -1 : Math.min(5, Math.floor(((d + 940) / 1040) * 6));
  });
  const on = (name: string) => (calm ? 0 : phase.get() >= 0 && seq[phase.get()] === name ? 1 : 0);
  const asciiOn = useTransform(phase, () => (hasAscii ? on('ascii') : 0));
  const thermalOn = useTransform(phase, () => on('thermal'));
  const cyanOn = useTransform(phase, () => on('cyan'));
  const negativeOn = useTransform(phase, () => on('negative'));

  // Rafales de glitch : une valeur tirée toutes les 70 px de déplacement, très brèves.
  const burst = useTransform(cam, (c) => {
    const f = clamp01(1 - Math.abs(z + c + 420) / 520);
    const tick = Math.floor((z + c) / 70);
    return !calm && f > 0.08 && rand(tick + i * 31) > 0.72 ? f : 0;
  });
  const dx = useTransform(burst, (b) => b * 10);
  const dxNeg = useTransform(burst, (b) => b * -10);
  const ghost = useTransform(burst, (b) => b * 0.75);
  const useBandStyle = (k: number, amp: number) => ({
    x: useTransform(burst, (b) => b * amp * (k % 2 ? -1 : 1)),
    opacity: burst,
    clipPath: useTransform(cam, (c) => {
      const tick = Math.floor((z + c) / 70);
      const top = rand(tick * 3 + i * 17 + k * 7) * 80;
      return `inset(${top}% 0% ${100 - top - 8 - rand(tick + k) * 8}% 0%)`;
    }),
  });
  const band1 = useBandStyle(0, 24);
  const band2 = useBandStyle(1, 18);
  const band3 = useBandStyle(2, 30);

  // Étiquettes de code : elles changent tous les 90 px de déplacement.
  const [tick, setTick] = useState(0);
  useMotionValueEvent(cam, 'change', (v) => {
    const k = Math.floor((z + v) / 90);
    setTick((p) => (p === k ? p : k));
  });

  return (
    <>
      {/* états de l'image */}
      <motion.div className="pf-layer" style={{ opacity: thermalOn }} aria-hidden>
        <img className="pf-img--thermal" src={src} alt="" draggable={false} />
        <span className="pf-heatmap" />
      </motion.div>
      <motion.div className="pf-layer" style={{ opacity: cyanOn }} aria-hidden>
        <img className="pf-img--cyan" src={src} alt="" draggable={false} />
      </motion.div>
      <motion.div className="pf-layer" style={{ opacity: negativeOn }} aria-hidden>
        <img className="pf-img--negative" src={src} alt="" draggable={false} />
      </motion.div>
      {hasAscii && (
        <motion.div className="pf-layer pf-layer--solid" style={{ opacity: asciiOn }} aria-hidden>
          <img
            className="pf-img--ascii"
            src={ascii}
            alt=""
            draggable={false}
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </motion.div>
      )}

      {/* décalage des couleurs et bandes qui glissent */}
      {!lite && (
        <>
          <motion.img
            className="pf-ghost pf-ghost--red"
            src={src}
            alt=""
            aria-hidden
            draggable={false}
            style={{ x: dx, opacity: ghost }}
          />
          <motion.img
            className="pf-ghost pf-ghost--cold"
            src={src}
            alt=""
            aria-hidden
            draggable={false}
            style={{ x: dxNeg, opacity: ghost }}
          />
          <motion.img
            className="pf-ghost pf-ghost--band"
            src={src}
            alt=""
            aria-hidden
            draggable={false}
            style={band1}
          />
          <motion.img
            className="pf-ghost pf-ghost--band pf-ghost--bandcold"
            src={src}
            alt=""
            aria-hidden
            draggable={false}
            style={band2}
          />
          <motion.img
            className="pf-ghost pf-ghost--band"
            src={src}
            alt=""
            aria-hidden
            draggable={false}
            style={band3}
          />
        </>
      )}

      {/* interface de suivi */}
      <motion.div className="pf-hud" style={{ opacity: hud }} aria-hidden>
        <motion.div className="pf-lines" style={{ opacity: lines }} />
        <motion.span className="pf-scan" style={{ top: scan }} />
        <i className="pf-br pf-br--tl" />
        <i className="pf-br pf-br--tr" />
        <i className="pf-br pf-br--bl" />
        <i className="pf-br pf-br--br" />

        {SPOTS.map((s, j) => {
          if (rand(tick * 2 + j * 5 + i) < 0.3) return null;
          const code = CODES[(Math.abs(tick) + j * 3 + i) % CODES.length];
          const num = String(Math.floor(rand(tick + j + i * 9) * 9999)).padStart(4, '0');
          return (
            <span key={j} className="pf-code" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
              <i className="pf-sq" />
              {code}-{num}
            </span>
          );
        })}

        <motion.div
          className="pf-target"
          style={{
            left: `${t.x}%`,
            top: `${t.y}%`,
            width: `${t.w}%`,
            height: `${t.h}%`,
            scale: box,
          }}
        >
          <i className="pf-br pf-br--tl" />
          <i className="pf-br pf-br--tr" />
          <i className="pf-br pf-br--bl" />
          <i className="pf-br pf-br--br" />
          <motion.svg className="pf-ring" viewBox="0 0 100 100" style={{ opacity: ring }}>
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="3 5"
            />
            <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <path d="M50 0v22M50 78v22M0 50h22M78 50h22" stroke="currentColor" strokeWidth="1" />
          </motion.svg>
          <motion.span className="pf-tag" style={{ opacity: lock }}>
            VERROUILLÉ
          </motion.span>
        </motion.div>
        <span className="pf-meta pf-meta--tl">SCAN {String(i + 1).padStart(2, '0')}</span>
      </motion.div>
    </>
  );
}

const LINES = [
  'CONTOURNEMENT DU PARE-FEU',
  'ÉCHANGE DE CLÉS RSA-4096',
  'INJECTION DU PAYLOAD',
  'ÉLÉVATION DE PRIVILÈGES',
  'TUNNEL CHIFFRÉ OUVERT',
  'SYNCHRONISATION DES ARCHIVES',
  'EFFACEMENT DES TRACES',
  'CONNEXION AU RÉSEAU CARTER',
];
const hex = (n: number) =>
  '0x' +
  Math.floor(rand(n) * 65535)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
const TEAR_COLORS = ['rgba(95,227,230,0.55)', 'rgba(214,71,31,0.55)', 'rgba(231,224,210,0.45)'];

/** Voile de piratage commun à tout l'écran : interface, lignes de terminal, bandes de déchirure. */
function ScreenHack({
  t,
  calm,
  photos,
}: {
  t: MotionValue<number>;
  calm: boolean;
  photos: number;
}) {
  const [tick, setTick] = useState(0);
  useMotionValueEvent(t, 'change', (v) => {
    const k = Math.floor(v * 60);
    setTick((p) => (p === k ? p : k));
  });
  const p = tick / 60;
  const late = p > 0.78;
  const tears = [0, 1, 2].map((n) => ({
    n,
    on: !calm && p > 0.04 && p < 0.97 && rand(tick * 3 + n * 11) > (late ? 0.42 : 0.84),
  }));

  return (
    <div className="pf-screen" aria-hidden>
      <div className="pf-vlines" />
      <i className="pf-sbr pf-sbr--tl" />
      <i className="pf-sbr pf-sbr--tr" />
      <i className="pf-sbr pf-sbr--bl" />
      <i className="pf-sbr pf-sbr--br" />

      <p className="pf-topbar">
        <span className="pf-dot" /> INTRUSION DÉTECTÉE
        <span className="pf-topbar__hex">{hex(tick + 3)}</span>
      </p>

      <ul className="pf-term">
        {Array.from({ length: 7 }, (_, n) => {
          const idx = (tick + n * 2) % LINES.length;
          return (
            <li key={n} style={{ opacity: 0.25 + ((n + 1) / 7) * 0.65 }}>
              <span>{hex(tick * 7 + n)}</span> {LINES[idx]}
            </li>
          );
        })}
      </ul>

      <svg
        className="pf-bigring"
        viewBox="0 0 100 100"
        style={{ opacity: Math.sin(Math.min(1, p) * Math.PI) * 0.55 }}
      >
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.25"
          strokeDasharray="1.2 2.2"
        />
        <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="0.2" />
        <path d="M50 0v14M50 86v14M0 50h14M86 50h14" stroke="currentColor" strokeWidth="0.3" />
      </svg>

      <div className="pf-progress">
        <span className="pf-progress__label">
          DÉCRYPTAGE {String(Math.round(p * 100)).padStart(2, '0')}%
        </span>
        <span className="pf-progress__bar">
          <i style={{ width: `${p * 100}%` }} />
        </span>
        <span className="pf-progress__label">{photos} FLUX</span>
      </div>

      {p > 0.8 && <p className="pf-granted">ACCÈS ACCORDÉ</p>}

      {tears.map(
        (b) =>
          b.on && (
            <i
              key={b.n}
              className="pf-tear"
              style={{
                top: `${rand(tick * 5 + b.n) * 100}%`,
                height: 2 + rand(tick + b.n * 9) * (late ? 22 : 9),
                background: TEAR_COLORS[b.n % 3],
                transform: `translateX(${(rand(tick * 2 + b.n) - 0.5) * 60}px)`,
              }}
            />
          ),
      )}
    </div>
  );
}

/** Filtre de décalage des couleurs (rouge / bleu) appliqué à toute la scène pendant les rafales. */
function ChromaDefs() {
  return (
    <svg width="0" height="0" aria-hidden className="pf-defs">
      <filter
        id="pf-chroma"
        colorInterpolationFilters="sRGB"
        x="-5%"
        y="-5%"
        width="110%"
        height="110%"
      >
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"
          result="r"
        />
        <feOffset in="r" dx="8" dy="0" result="ro" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"
          result="g"
        />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"
          result="b"
        />
        <feOffset in="b" dx="-8" dy="0" result="bo" />
        <feBlend in="ro" in2="g" mode="screen" result="rg" />
        <feBlend in="rg" in2="bo" mode="screen" />
      </filter>
    </svg>
  );
}

function Frame({
  i,
  src,
  cam,
  k,
  calm,
  lite,
}: {
  i: number;
  src: string;
  cam: MotionValue<number>;
  k: number;
  calm: boolean;
  lite: boolean;
}) {
  const l = LAYOUT[i % LAYOUT.length] ?? FALLBACK_LAYOUT;
  // apparition dans la profondeur, disparition en passant la caméra
  const opacity = useTransform(cam, (c) => {
    const d = l.z + c;
    return Math.max(0, Math.min(1, (d + 2400) / 900, 1 - (d - 450) / 300));
  });

  return (
    <motion.div
      className="pf-frame"
      style={{
        width: `${l.w * k}vmin`,
        x: `calc(-50% + ${l.x * k}vmin)`,
        y: `calc(-50% + ${l.y * k}vmin)`,
        z: l.z,
        rotateY: l.ry,
        rotateZ: l.rz,
        opacity,
      }}
    >
      <img src={src} alt="" draggable={false} decoding="async" />
      {HACKED.has(i) && <HackOverlay i={i} src={src} z={l.z} cam={cam} calm={calm} lite={lite} />}
    </motion.div>
  );
}

export default function PhotoFlight({ photos, onDone, duration = 4.4, force = false }: Props) {
  const systemReduce = useReducedMotion();
  const reduce = systemReduce && !force;
  /** Sans glitch ni secousses : uniquement si le système réduit les animations ET que la lecture complète n'est pas forcée. */
  const calm = !!systemReduce && !force;
  // moins de photos sur mobile pour les performances
  const isMobile = useSyncExternalStore(subscribeMobile, readMobile, readMobileOnServer);
  const count = Math.min(photos.length, LAYOUT.length, isMobile ? 7 : LAYOUT.length);
  const spread = isMobile ? MOBILE_SPREAD : 1;

  // Le rappel est lu au moment de la fin : un nouveau rendu du parent ne redémarre pas l'animation.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const t = useMotionValue(0); // progression 0 → 1
  const cam = useTransform(t, [0, 1], [0, CAM_TRAVEL]); // la caméra avance
  const rot = useTransform(t, [0, 1], [-5, 6]); // léger roulis
  const sway = useTransform(t, [0, 0.5, 1], [-3, 4, 0]); // léger lacet
  const layer = useTransform(t, [0, 0.78, 1], [1, 1, 0]); // fondu final
  const flash = useTransform(t, [0.55, 0.9], [0, 0.55]); // lueur avant la sortie

  // Secousses de tout l'écran : rafales brèves (décalage des couleurs et déplacement horizontal).
  const shake = useTransform(t, (v) => {
    if (calm) return 0;
    const k = Math.floor(v * 60);
    const late = v > 0.8;
    return v > 0.1 && v < 0.97 && rand(k + 7) > (late ? 0.55 : 0.88) ? (late ? 1 : 0.7) : 0;
  });
  const fxX = useTransform(shake, (b) => b * (rand(Math.floor(t.get() * 60)) > 0.5 ? 14 : -14));
  const fxFilter = useTransform(shake, (b) => (b > 0 ? 'url(#pf-chroma) saturate(1.4)' : 'none'));

  useEffect(() => {
    const c = animate(t, 1, {
      duration: reduce ? 0.6 : duration,
      ease: [0.5, 0.05, 0.25, 1],
      onComplete: () => onDoneRef.current(),
    });
    return () => c.stop();
  }, [t, reduce, duration]);

  return (
    <motion.div className="pf-root" style={{ opacity: layer }} aria-hidden>
      <ChromaDefs />
      <motion.div className="pf-fx" style={{ x: fxX, filter: fxFilter }}>
        <div className="pf-stage">
          <motion.div className="pf-world" style={{ z: cam, rotateZ: rot, rotateY: sway }}>
            {!reduce &&
              photos
                .slice(0, count)
                .map((src, i) => (
                  <Frame
                    key={i}
                    i={i}
                    src={src}
                    cam={cam}
                    k={spread}
                    calm={calm}
                    lite={spread !== 1}
                  />
                ))}
          </motion.div>
        </div>
        <motion.div className="pf-flash" style={{ opacity: flash }} />
      </motion.div>
      <ScreenHack t={t} calm={calm} photos={Math.min(count, photos.length)} />
      <button type="button" className="pf-skip" onClick={onDone} aria-label="Passer l'introduction">
        Passer
      </button>
    </motion.div>
  );
}
