"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";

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

// x/y en vmin, z en px, ry/rz en degrés, w = largeur en vmin
const LAYOUT = [
  { x: -26, y: -8, z: -2600, ry: 28, rz: -4, w: 34 }, { x: 24, y: 10, z: -2300, ry: -26, rz: 3, w: 30 },
  { x: -6, y: -22, z: -1900, ry: 12, rz: 6, w: 26 }, { x: 30, y: -14, z: -1500, ry: -34, rz: -5, w: 32 },
  { x: -32, y: 14, z: -1200, ry: 30, rz: 4, w: 30 }, { x: 8, y: 18, z: -850, ry: -14, rz: -3, w: 28 },
  { x: -22, y: -16, z: -500, ry: 24, rz: 7, w: 30 }, { x: 28, y: 6, z: -200, ry: -30, rz: -6, w: 34 },
  { x: -34, y: 4, z: 150, ry: 36, rz: 2, w: 28 }, { x: 14, y: -20, z: 400, ry: -22, rz: 5, w: 30 },
];

/** Photos qui reçoivent l'effet « piratage » (suivi HUD + glitch) : seulement certaines, réparties dans le tunnel. */
const HACKED = new Set([1, 3, 5, 7]);
// Cadre de suivi sur le sujet (en % de la photo) : x, y, largeur, hauteur.
const TARGETS = [
  { x: 33, y: 14, w: 34, h: 26 }, { x: 38, y: 18, w: 30, h: 24 }, { x: 30, y: 12, w: 36, h: 28 },
  { x: 36, y: 16, w: 32, h: 25 }, { x: 34, y: 20, w: 33, h: 24 }, { x: 31, y: 15, w: 35, h: 27 },
  { x: 37, y: 13, w: 31, h: 26 }, { x: 32, y: 17, w: 34, h: 25 }, { x: 35, y: 19, w: 32, h: 24 }, { x: 33, y: 14, w: 33, h: 27 },
];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const rand = (n: number) => {
  const r = Math.sin(n * 12.9898) * 43758.5453;
  return r - Math.floor(r);
};

/**
 * Effet « piratage » : la caméra verrouille le sujet (cadre de suivi qui se resserre, ligne de balayage,
 * mentions techniques) et l'image se dérègle par à-coups brefs (décalage des couleurs, bande déplacée).
 * `calm` : sans glitch (réduire les animations) ; `lite` : sans calques fantômes (mobile).
 */
function HackOverlay({ i, src, z, cam, calm, lite }: { i: number; src: string; z: number; cam: MotionValue<number>; calm: boolean; lite: boolean }) {
  const t = TARGETS[i % TARGETS.length];
  // 0 → 1 → 0 quand la photo traverse la zone de « verrouillage »
  const focus = useTransform(cam, (c) => clamp01(1 - Math.abs(z + c + 420) / 520));
  const hud = useTransform(focus, [0, 0.12, 1], [0, 1, 1]);
  const lock = useTransform(focus, [0.5, 0.65], [0, 1]);
  const box = useTransform(focus, [0, 1], [1.35, 1]);
  const scan = useTransform(cam, (c) => `${clamp01((z + c + 900) / 900) * 100}%`);
  const lines = useTransform(focus, (f) => f * 0.5);
  // Rafales de glitch : une valeur tirée toutes les 70 px de déplacement, environ 2 à 3 par seconde, très brèves.
  const burst = useTransform(cam, (c) => {
    const f = clamp01(1 - Math.abs(z + c + 420) / 520);
    const tick = Math.floor((z + c) / 70);
    return !calm && f > 0.08 && rand(tick + i * 31) > 0.8 ? f : 0;
  });
  const dx = useTransform(burst, (b) => b * 9);
  const dxNeg = useTransform(burst, (b) => b * -9);
  const dxBand = useTransform(burst, (b) => b * 22);
  const ghost = useTransform(burst, (b) => b * 0.7);
  const band = useTransform(cam, (c) => {
    const tick = Math.floor((z + c) / 70);
    const top = rand(tick * 3 + i * 17) * 78;
    return `inset(${top}% 0% ${100 - top - 12}% 0%)`;
  });

  return (
    <>
      {!lite && (
        <>
          <motion.img className="pf-ghost pf-ghost--red" src={src} alt="" aria-hidden draggable={false} style={{ x: dx, opacity: ghost }} />
          <motion.img className="pf-ghost pf-ghost--cold" src={src} alt="" aria-hidden draggable={false} style={{ x: dxNeg, opacity: ghost }} />
          <motion.img className="pf-ghost pf-ghost--band" src={src} alt="" aria-hidden draggable={false} style={{ x: dxBand, opacity: burst, clipPath: band }} />
        </>
      )}
      <motion.div className="pf-hud" style={{ opacity: hud }} aria-hidden>
        <motion.div className="pf-lines" style={{ opacity: lines }} />
        <motion.span className="pf-scan" style={{ top: scan }} />
        {/* cadre extérieur */}
        <i className="pf-br pf-br--tl" /><i className="pf-br pf-br--tr" /><i className="pf-br pf-br--bl" /><i className="pf-br pf-br--br" />
        {/* cadre de suivi du sujet */}
        <motion.div className="pf-target" style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%`, scale: box }}>
          <i className="pf-br pf-br--tl" /><i className="pf-br pf-br--tr" /><i className="pf-br pf-br--bl" /><i className="pf-br pf-br--br" />
          <b className="pf-cross" />
          <motion.span className="pf-tag" style={{ opacity: lock }}>VERROUILLÉ</motion.span>
        </motion.div>
        <span className="pf-meta pf-meta--tl">SCAN {String(i + 1).padStart(2, "0")}</span>
        <span className="pf-meta pf-meta--bl">SIGNAL {70 + ((i * 7) % 28)}%</span>
      </motion.div>
    </>
  );
}

function Frame({ i, src, cam, k, calm, lite }: { i: number; src: string; cam: MotionValue<number>; k: number; calm: boolean; lite: boolean }) {
  const l = LAYOUT[i % LAYOUT.length];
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
  const [count, setCount] = useState(Math.min(photos.length, LAYOUT.length));
  const [spread, setSpread] = useState(1);

  // Le rappel est lu au moment de la fin : un nouveau rendu du parent ne redémarre pas l'animation.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    // moins de photos sur mobile pour les performances
    if (matchMedia("(max-width: 700px)").matches) {
      setCount((c) => Math.min(c, 7));
      setSpread(MOBILE_SPREAD);
    }
  }, []);

  const t = useMotionValue(0); // progression 0 → 1
  const cam = useTransform(t, [0, 1], [0, CAM_TRAVEL]); // la caméra avance
  const rot = useTransform(t, [0, 1], [-5, 6]); // léger roulis
  const sway = useTransform(t, [0, 0.5, 1], [-3, 4, 0]); // léger lacet
  const layer = useTransform(t, [0, 0.78, 1], [1, 1, 0]); // fondu final
  const flash = useTransform(t, [0.55, 0.9], [0, 0.55]); // lueur avant la sortie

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
      <div className="pf-stage">
        <motion.div className="pf-world" style={{ z: cam, rotateZ: rot, rotateY: sway }}>
          {!reduce && photos.slice(0, count).map((src, i) => <Frame key={i} i={i} src={src} cam={cam} k={spread} calm={!!systemReduce} lite={spread !== 1} />)}
        </motion.div>
      </div>
      <motion.div className="pf-flash" style={{ opacity: flash }} />
      <button type="button" className="pf-skip" onClick={onDone} aria-label="Passer l'introduction">
        Passer
      </button>
    </motion.div>
  );
}
