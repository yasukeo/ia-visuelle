"use client";
import { MotionConfig, motion, useInView } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { defil, hauteur, lisse, part, sortie } from "@/lib/defilement";
import { SIGNATURE } from "@/lib/etoile";

export default function Mouvement({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Appelle `f` à chaque image du défilement ; une seule fois, avec `calme` à vrai, si les animations sont réduites. */
export function useDefile(f: (dt: number, calme: boolean) => void) {
  const r = useRef(f);
  useEffect(() => { r.current = f; });
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { r.current(0, true); return; }
    const g = (dt: number) => r.current(dt, false);
    defil.scenes.add(g); return () => { defil.scenes.delete(g); };
  }, []);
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
export function Chapitre({ id, className = "", premier = false, balise = "section", arrivee = 0.42, children }: { id: string; className?: string; premier?: boolean; balise?: "section" | "footer"; /** moment où le contenu commence à apparaître */ arrivee?: number; children: ReactNode }) {
  const plan = useRef<HTMLDivElement>(null), [pret, setPret] = useState(premier);
  useDefile((_, calme) => {
    const el = plan.current; if (!el) return;
    const a = premier || calme ? 1 : part(id), b = calme || balise === "footer" ? 0 : sortie(id), cle = `${a} ${b}`;
    if (a > 0.58) setPret(true);
    if (el.dataset.cle === cle) return; // immobile ou hors écran : rien à écrire
    el.dataset.cle = cle;
    const H = innerHeight, s = b > 0 ? 1 + b * 0.16 : 1 - (1 - a) * 0.14, pivot = b > 0 ? hauteur(id) - H / 2 : H / 2, o = Math.min(lisse(arrivee, Math.min(0.97, arrivee + 0.38), a), 1 - lisse(0.1, 0.52, b));
    el.style.transform = s === 1 ? "none" : `translate3d(0,${((b - (1 - a)) * H * 0.62 + pivot * (1 - s)).toFixed(2)}px,0) scale(${s.toFixed(5)})`;
    el.style.opacity = String(o); el.style.pointerEvents = o > 0.5 ? "auto" : "none";
  });
  const Balise = balise;
  return (
    <Pret value={pret}>
      <Balise id={id} className={className}><div ref={plan} className="plan" style={premier ? undefined : { opacity: 0 }}>{children}</div></Balise>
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
