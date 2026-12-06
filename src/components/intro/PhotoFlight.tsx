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

function Frame({ i, src, cam, k }: { i: number; src: string; cam: MotionValue<number>; k: number }) {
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
          {!reduce && photos.slice(0, count).map((src, i) => <Frame key={i} i={i} src={src} cam={cam} k={spread} />)}
        </motion.div>
      </div>
      <motion.div className="pf-flash" style={{ opacity: flash }} />
      <button type="button" className="pf-skip" onClick={onDone} aria-label="Passer l'introduction">
        Passer
      </button>
    </motion.div>
  );
}
