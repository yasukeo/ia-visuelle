"use client";
import { iris } from "./Iris";
import { allerA, dansChapitre, defil, film, haut, part, sauterA } from "@/lib/defilement";
import { useDefile } from "./Mouvement";
import { basculerSon } from "@/lib/son";
import { useCallback, useEffect, useRef, useState } from "react";

const CH = [["mur", "Accueil"], ["probleme", "Avant, après"], ["donnees", "Les photos"], ["lora", "La méthode"], ["naissance", "La naissance"], ["atelier", "L'atelier"], ["resultats", "Les résultats"], ["limites", "Les limites"], ["equipe", "L'équipe"]] as const;

export default function Chapitres() {
  const [ici, setIci] = useState(0), [scene, setScene] = useState(false), actuel = useRef(0), cible = useRef<number | null>(null), iris1 = useRef(false), oubli = useRef(0), enFilm = useRef(false), [bruit, setBruit] = useState(false);
  const fil = useRef<HTMLDivElement>(null);
  const suivre = useCallback(() => {
    let n = 0;
    CH.forEach(([id], i) => { if (dansChapitre(id) > -innerHeight * 0.45) n = i; });
    if (part("equipe") > 0.99) n = CH.length - 1;
    if (n !== actuel.current) { actuel.current = n; setIci(n); }
    if (fil.current) fil.current.style.transform = `scaleX(${Math.min(1, dansChapitre("mur") / Math.max(1, dansChapitre("mur") - dansChapitre("equipe"))).toFixed(4)})`;
  }, []);
  useDefile(suivre);
  const aller = useCallback((i: number) => {
    const n = Math.max(0, Math.min(CH.length - 1, i));
    const poser = (k: number) => { actuel.current = k; setIci(k); sauterA(haut(CH[k][0])); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { poser(n); return; }
    if (iris1.current) { cible.current = n; return; }
    // chapitre voisin : on traverse la page ; plus loin : on passe par la porte
    if (Math.abs(n - actuel.current) <= 1) {
      const presse = defil.guide && enFilm.current; enFilm.current = CH[n][0] === "atelier" && CH[actuel.current][0] === "naissance";
      cible.current = n;
      const y = haut(CH[n][0]), d = Math.abs(y - scrollY) / innerHeight;
      // la naissance se regarde ; une seconde pression abrège
      if (enFilm.current && !presse) allerA(y, Math.max(1.4, d * 1.9), film); else allerA(y, presse ? 1.1 : Math.min(2.4, 1.25 + Math.max(0, d - 1) * 0.45));
      clearTimeout(oubli.current); oubli.current = window.setTimeout(() => { cible.current = null; }, 700);
      return;
    }
    cible.current = n; iris1.current = true;
    const jouer = () => { let vers = n; void iris(() => { vers = cible.current!; poser(vers); }).then(() => { const suite = cible.current!; if (suite !== vers) jouer(); else { cible.current = null; iris1.current = false; } }); };
    jouer();
  }, []);
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      const s = e.key === "ArrowRight" || e.key === "PageDown" ? 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 0;
      if (s) { e.preventDefault(); aller((cible.current ?? actuel.current) + s); }
    };
    const plein = () => { const p = !!document.fullscreenElement; setScene(p); document.documentElement.classList.toggle("presente", p); requestAnimationFrame(() => sauterA(haut(CH[actuel.current][0]))); };
    // liens internes de la page (« Essayer l'atelier »)
    const lien = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('main a[href^="#"], footer a[href^="#"]'), i = a ? CH.findIndex(([id]) => `#${id}` === a.getAttribute("href")) : -1;
      if (i < 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); aller(i);
    };
    document.addEventListener("click", lien);
    suivre();
    addEventListener("scroll", suivre, { passive: true }); addEventListener("keydown", clavier); document.addEventListener("fullscreenchange", plein);
    return () => { document.removeEventListener("click", lien); removeEventListener("scroll", suivre); removeEventListener("keydown", clavier); document.removeEventListener("fullscreenchange", plein); };
  }, [aller, suivre]);
  const sombre = ici === 0 || ici === 4 || ici === 5 || ici === 8;
  return (
    <>
      <div ref={fil} className="fil" style={{ transform: "scaleX(0)" }} aria-hidden="true" />
      <nav className={`rail ${sombre ? "sombre" : ""}`} aria-label="Chapitres">
        {CH.map(([id, nom], i) => <a key={id} href={`#${id}`} aria-current={i === ici ? "true" : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); history.replaceState(null, "", `#${id}`); aller(i); }}><i className="khatam" /><span>{nom}</span></a>)}
      </nav>
      <div className="outils">
      <button className={`sonner ${sombre ? "sombre" : ""}`} aria-pressed={bruit} title="Son des tesselles" onClick={() => void basculerSon().then(setBruit)}>
        <span>Son</span><i /><i /><i />
      </button>
      <button className={`presenter ${sombre ? "sombre" : ""}`} onClick={() => (scene ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} title="Flèches gauche et droite pour changer de chapitre">
        {scene ? "Quitter" : "Présenter"}
      </button>
      </div>
    </>
  );
}
