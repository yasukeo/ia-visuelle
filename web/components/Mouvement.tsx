"use client";
import { MotionConfig, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { lisse } from "@/lib/defilement";
import { SIGNATURE } from "@/lib/etoile";

export default function Mouvement({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Vrai dès que le chapitre a assez remplacé le précédent pour que son contenu entre en scène. */
const Pret = createContext(true);
export function useVu(ref: RefObject<Element | null>, amount: number) {
  const vu = useInView(ref, { once: true, amount });
  return useContext(Pret) && vu;
}

/**
 * Un chapitre n'a ni fond ni bord. Pendant le passage au suivant, les deux restent presque en place :
 * l'un grandit et s'efface, l'autre arrive de plus loin. On avance dans la page au lieu de la faire défiler.
 */
export function Chapitre({ id, className = "", premier = false, balise = "section", children }: { id: string; className?: string; premier?: boolean; balise?: "section" | "footer"; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), calme = useReducedMotion(), [pret, setPret] = useState(premier);
  const { scrollYProgress: entree } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const { scrollYProgress: sortie } = useScroll({ target: ref, offset: ["end end", "end start"] });
  const e = () => (premier || calme ? 1 : entree.get()), s = () => (calme || balise === "footer" ? 0 : sortie.get());
  const tenir = () => (typeof window === "undefined" ? 0 : innerHeight * 0.62);
  const y = useTransform(() => { const a = e(), b = s(); return (b - (1 - a)) * tenir(); });
  const scale = useTransform(() => { const a = e(), b = s(); return b > 0 ? 1 + b * 0.16 : 1 - (1 - a) * 0.14; });
  const opacity = useTransform(() => { const a = e(), b = s(); return Math.min(lisse(0.42, 0.8, a), 1 - lisse(0.1, 0.52, b)); });
  const transformOrigin = useTransform(() => { const b = s(); e(); return b > 0 ? "50% calc(100% - 50svh)" : "50% 50svh"; });
  const pointerEvents = useTransform(() => (opacity.get() > 0.5 ? "auto" : "none"));
  useMotionValueEvent(entree, "change", (v) => { if (v > 0.58) setPret(true); });
  useEffect(() => { if (calme || entree.get() > 0.58) setPret(true); }, [calme, entree]);
  const Balise = balise;
  return (
    <Pret value={pret}>
      <Balise id={id} ref={ref as RefObject<HTMLElement & HTMLDivElement>} className={className}>
        <motion.div className="plan" style={{ y, scale, opacity, transformOrigin, pointerEvents }}>{children}</motion.div>
      </Balise>
    </Pret>
  );
}

/** Titre de chapitre : les mots se posent l'un après l'autre, comme des tesselles. */
export function Titre({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null), vu = useVu(ref, 0.3);
  return (
    <motion.h2 ref={ref} className="titre" initial="cache" animate={vu ? "pose" : "cache"} transition={{ staggerChildren: 0.045 }}>
      {children.split(" ").map((mot, i) => (
        <span key={i}><motion.span className="mot" variants={{ cache: { opacity: 0, y: "0.5em", rotate: 5 }, pose: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.75, ease: SIGNATURE } } }}>{mot}</motion.span>{" "}</span>
      ))}
    </motion.h2>
  );
}

export function Monte({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), vu = useVu(ref, 0.3);
  return (
    <motion.div ref={ref} className={className} initial={{ opacity: 0, y: 22 }} animate={vu ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }} transition={{ duration: 0.8, ease: SIGNATURE, delay: 0.12 }}>
      {children}
    </motion.div>
  );
}
