"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { Brand, Photo } from "@/config/types";
import { HeroBackdrop } from "@/components/ui/HeroBackdrop";
import PhotoFlight from "./PhotoFlight";

const FLIGHT_DURATION = 4.4; // secondes
const FLIGHT_MAX = 10; // emplacements disponibles dans PhotoFlight

/** Grain + vignette de la page d'entrée. */
function FilmLook() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,#080808_100%)]"
      />
      <div aria-hidden className="pointer-events-none absolute -inset-[10%] opacity-[0.07] mix-blend-overlay grain-layer animate-grain" />
    </>
  );
}

/** Bouton ENTRER : filet fin, remplissage ivoire qui monte et interlettrage qui s'ouvre au survol / focus. */
function EnterButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Entrer sur le site Carter Family"
      className="group relative overflow-hidden border border-or/30 px-14 py-[1.15rem] text-[0.85rem] uppercase tracking-[0.5em] text-ivoire outline-none transition-[letter-spacing,border-color,color,transform] duration-700 ease-expo hover:border-ivoire hover:tracking-[0.62em] hover:text-noir focus-visible:border-ivoire focus-visible:tracking-[0.62em] focus-visible:text-noir active:scale-[0.98]"
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-bottom scale-y-0 bg-ivoire transition-transform duration-[600ms] ease-expo group-hover:scale-y-100 group-focus-visible:scale-y-100"
      />
      <span className="relative block pl-[0.5em] transition-[padding] duration-700 ease-expo group-hover:pl-[0.62em] group-focus-visible:pl-[0.62em]">
        Entrer
      </span>
    </button>
  );
}

type Props = {
  cover: { entrance: Photo; hero: Photo };
  /** Photographies de la traversée (membres, véhicules, souvenirs, moments). */
  tunnel: Photo[];
  brand: Brand;
  /** Le site peut s'animer (titre, navigation). */
  onReveal: () => void;
  /** L'introduction a entièrement disparu. */
  onDone: () => void;
};

export function Intro({ cover, tunnel, brand, onReveal, onDone }: Props) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"entrance" | "flight">("entrance");
  const [forceMotion, setForceMotion] = useState(false);
  const [exiting, setExiting] = useState(false);
  const finished = useRef(false);
  const preloaded = useRef<HTMLImageElement[]>([]);

  const flightPhotos = useMemo(
    () => tunnel.slice(0, FLIGHT_MAX).map((photo) => photo.thumb ?? photo.src),
    [tunnel],
  );

  // Précharge les photographies de la traversée pendant que le visiteur contemple la page d'entrée.
  useEffect(() => {
    preloaded.current = flightPhotos.map((url) => {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      return img;
    });
    return () => {
      preloaded.current = [];
    };
  }, [flightPhotos]);

  // Parallaxe de pointeur à deux profondeurs : lueurs au loin (sens inverse), faisceau au premier plan.
  const mx = useSpring(0, { stiffness: 40, damping: 20 });
  const my = useSpring(0, { stiffness: 40, damping: 20 });
  const farX = useTransform(mx, (v) => v * -18);
  const farY = useTransform(my, (v) => v * -18);
  const nearX = useTransform(mx, (v) => v * 34);
  const nearY = useTransform(my, (v) => v * 34);

  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduced, mx, my]);

  /** Fin de l'introduction (traversée terminée, « Passer », ou accès direct) : le site se dévoile. */
  const leave = () => {
    if (finished.current) return;
    finished.current = true;
    onReveal();
    setExiting(true);
  };

  const enter = () => {
    if (phase !== "entrance") return;
    // Sans photographie, ou avec « réduire les animations », on va directement au site.
    if (flightPhotos.length === 0 || reduced) {
      leave();
      return;
    }
    setPhase("flight");
  };

  /** Visiteur qui a réduit les animations : la traversée est sautée, mais il peut la lancer volontairement. */
  const playAnyway = () => {
    setForceMotion(true);
    setPhase("flight");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && leave();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const inFlight = phase === "flight";
  const [first = "", second = ""] = brand.name.split(" ");

  return (
    <motion.div
      role="dialog"
      aria-label="Introduction Carter Family"
      className="fixed inset-0 z-[100] overflow-hidden bg-noir"
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: exiting ? 0.6 : 0, ease: "easeInOut" }}
      onAnimationComplete={() => exiting && onDone()}
      style={{ pointerEvents: exiting ? "none" : "auto" }}
    >
      {/* Fond de l'accueil : la traversée se dissout dessus, puis l'introduction disparaît sans raccord */}
      {inFlight && (
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <HeroBackdrop photo={cover.hero} />
        </div>
      )}

      {/* ───────── Page d'entrée : fond animé, sans photographie ───────── */}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        animate={{ opacity: inFlight ? 0 : 1 }}
        transition={{ duration: inFlight ? 1.4 : 0, delay: inFlight ? 0.5 : 0, ease: "easeInOut" }}
      >
        {/* lueurs or et bordeaux qui dérivent */}
        <motion.div className="absolute -inset-[10%]" style={{ x: farX, y: farY }}>
          <div className="absolute left-[8%] top-[10%] size-[60vmax] rounded-full bg-[radial-gradient(closest-side,rgba(184,154,86,0.22),transparent)] mix-blend-screen animate-drift-a" />
          <div className="absolute -bottom-[10%] -right-[4%] size-[70vmax] rounded-full bg-[radial-gradient(closest-side,rgba(72,21,29,0.7),transparent)] mix-blend-screen animate-drift-b" />
        </motion.div>
        {/* faisceau de lumière qui respire */}
        <motion.div className="absolute -inset-[10%]" style={{ x: nearX, y: nearY }}>
          <motion.div
            className="absolute left-1/2 -top-[10%] h-[120%] w-[34vw] -translate-x-1/2 -skew-x-[14deg] bg-[linear-gradient(90deg,transparent,rgba(231,224,210,0.5),transparent)] blur-[60px]"
            animate={reduced ? { opacity: 0.08 } : { opacity: [0.05, 0.16, 0.05] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
        <FilmLook />
      </motion.div>

      {/* ───────── Page d'entrée : identité et bouton ───────── */}
      <AnimatePresence>
        {!inFlight && (
          <motion.div key="entrance" className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}>
            <motion.h1
              className="pointer-events-none absolute inset-x-0 top-[clamp(3rem,14vh,8.75rem)] pl-[0.28em] text-center font-display text-[clamp(1.6rem,4vw,3rem)] font-light uppercase"
              initial={{ opacity: 0, letterSpacing: "0.5em" }}
              animate={{ opacity: 1, letterSpacing: "0.28em" }}
              transition={{ duration: 2.4, delay: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <span className="sr-only">{brand.name}</span>
              <span aria-hidden>{first}</span>
              <span aria-hidden className="mt-[0.6em] block text-[0.4em] font-normal italic normal-case tracking-[0.7em] text-or">
                {second}
              </span>
            </motion.h1>

            {/* Bouton ENTRER — centré exactement */}
            <div className="absolute inset-0 grid place-items-center">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8, duration: 1.2 }}>
                <EnterButton onClick={enter} />
              </motion.div>
            </div>

            {reduced && flightPhotos.length > 0 && (
              <motion.button
                type="button"
                onClick={playAnyway}
                className="absolute inset-x-0 top-[calc(50%+4.5rem)] mx-auto w-fit px-3 py-2 text-xs text-ivoire/60 underline decoration-ivoire/20 underline-offset-4 transition-colors duration-300 hover:text-ivoire focus-visible:text-ivoire"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.2, duration: 1.2 }}
              >
                Voir l’animation d’entrée
              </motion.button>
            )}

            <motion.button
              type="button"
              onClick={leave}
              className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[clamp(1.25rem,3vw,2.75rem)] px-2 py-3 text-xs text-ivoire/60 transition-colors duration-300 hover:text-ivoire focus-visible:text-ivoire"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.4, duration: 1.2 }}
            >
              Passer l’introduction
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ───────── Traversée photographique ───────── */}
      {inFlight && (
        <motion.div
          className="absolute inset-0 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
        >
          <PhotoFlight photos={flightPhotos} onDone={leave} duration={FLIGHT_DURATION} force={forceMotion} />
        </motion.div>
      )}
    </motion.div>
  );
}
