"use client";
import { motion, useScroll } from "motion/react";
import { iris } from "./Iris";
import { allerA, haut, sauterA } from "@/lib/defilement";
import { useCallback, useEffect, useRef, useState } from "react";

const CH = [["mur", "Accueil"], ["probleme", "Avant, après"], ["donnees", "Les photos"], ["lora", "La méthode"], ["atelier", "L'atelier"], ["resultats", "Les résultats"], ["limites", "Les limites"], ["equipe", "L'équipe"]] as const;

export default function Chapitres() {
  const [ici, setIci] = useState(0), [scene, setScene] = useState(false), actuel = useRef(0), cible = useRef<number | null>(null), iris1 = useRef(false), oubli = useRef(0);
  const { scrollYProgress } = useScroll();
  const aller = useCallback((i: number) => {
    const n = Math.max(0, Math.min(CH.length - 1, i));
    const poser = (k: number) => { actuel.current = k; setIci(k); sauterA(haut(CH[k][0])); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { poser(n); return; }
    if (iris1.current) { cible.current = n; return; }
    // chapitre voisin : on traverse la page ; plus loin : on passe par la porte
    if (Math.abs(n - actuel.current) <= 1) {
      cible.current = n;
      const y = haut(CH[n][0]), d = Math.abs(y - scrollY) / innerHeight;
      allerA(y, Math.min(2.4, 1.25 + Math.max(0, d - 1) * 0.45));
      clearTimeout(oubli.current); oubli.current = window.setTimeout(() => { cible.current = null; }, 700);
      return;
    }
    cible.current = n; iris1.current = true;
    const jouer = () => { let vers = n; void iris(() => { vers = cible.current!; poser(vers); }).then(() => { const suite = cible.current!; if (suite !== vers) jouer(); else { cible.current = null; iris1.current = false; } }); };
    jouer();
  }, []);
  useEffect(() => {
    const suivre = () => {
      let n = 0;
      CH.forEach(([id], i) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.45) n = i; });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) n = CH.length - 1;
      if (n !== actuel.current) { actuel.current = n; setIci(n); }
    };
    const clavier = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      const s = e.key === "ArrowRight" || e.key === "PageDown" ? 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 0;
      if (s) { e.preventDefault(); aller((cible.current ?? actuel.current) + s); }
    };
    const plein = () => { const p = !!document.fullscreenElement; setScene(p); document.documentElement.classList.toggle("presente", p); requestAnimationFrame(() => sauterA(haut(CH[actuel.current][0]))); };
    suivre();
    addEventListener("scroll", suivre, { passive: true }); addEventListener("keydown", clavier); document.addEventListener("fullscreenchange", plein);
    return () => { removeEventListener("scroll", suivre); removeEventListener("keydown", clavier); document.removeEventListener("fullscreenchange", plein); };
  }, [aller]);
  const sombre = ici === 0 || ici === 4 || ici === 7;
  return (
    <>
      <motion.div className="fil" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <nav className={`rail ${sombre ? "sombre" : ""}`} aria-label="Chapitres">
        {CH.map(([id, nom], i) => <a key={id} href={`#${id}`} aria-current={i === ici ? "true" : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); history.replaceState(null, "", `#${id}`); aller(i); }}><i className="khatam" /><span>{nom}</span></a>)}
      </nav>
      <button className={`presenter ${sombre ? "sombre" : ""}`} onClick={() => (scene ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} title="Flèches gauche et droite pour changer de chapitre">
        {scene ? "Quitter" : "Présenter"}
      </button>
    </>
  );
}
