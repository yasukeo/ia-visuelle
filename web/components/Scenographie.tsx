"use client";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { allerA, borne, defil, haut, sauterA } from "@/lib/defilement";
import { CREUX, sommets } from "@/lib/etoile";

const MurZellige = dynamic(() => import("./MurZellige"), { ssr: false });

/** La page n'a qu'un seul fond. Il change de couleur à l'entrée de ces chapitres. */
const TEINTES = [["probleme", "#f5f8f7"], ["atelier", "#0c1633"], ["resultats", "#f5f8f7"], ["equipe", "#1437a6"]] as const;
const DEPART = "#1437a6";
const PLACE = "place";
const CHAPITRES = ["mur", "probleme", "donnees", "lora", "atelier", "resultats", "limites", "equipe"];

export default function Scenographie() {
  const fond = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = fond.current!, etoiles = [...base.children] as HTMLElement[];

    let ancien = "";
    const peindre = () => {
      const w = innerWidth, h = innerHeight;
      let sol: string = DEPART, vers = "", p = 0;
      for (const [id, c] of TEINTES) {
        const q = borne(1 - (document.getElementById(id)?.getBoundingClientRect().top ?? h) / h);
        if (q >= (calme ? 0.5 : 0.84)) sol = c; else { if (q > 0) { vers = c; p = q; } break; }
      }
      const cle = `${sol}${vers}${p}${w}${h}`;
      if (cle === ancien) return;
      ancien = cle;
      base.style.background = sol;
      const R = (Math.hypot(w, h) / 2 / CREUX) * 1.03;
      etoiles.forEach((e, i) => {
        // deux liserés précèdent la couleur du chapitre suivant
        const u = vers && !calme ? borne((p - 0.16 - i * 0.022) / 0.6) : 0;
        e.style.visibility = u ? "visible" : "hidden";
        if (!u) return;
        if (i === 2) e.style.background = vers;
        e.style.clipPath = `polygon(${sommets(w / 2, h / 2, R * Math.pow(u, 1.7), (1 - u) * 0.9).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
      });
    };

    peindre();
    addEventListener("scroll", peindre, { passive: true }); addEventListener("resize", peindre);
    if (calme) return () => { removeEventListener("scroll", peindre); removeEventListener("resize", peindre); };

    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { duration: 1.6 } });
    defil.lenis = lenis;
    let id = 0, sens = 1, calmeDepuis = 0, doigt = false, dernier = scrollY, repos = scrollY;
    // après un rechargement, on revient au même endroit du même chapitre, jamais entre deux
    const noter = () => { const c = CHAPITRES.findLast((c) => haut(c) <= scrollY + 2) ?? "mur"; try { sessionStorage.setItem(PLACE, JSON.stringify([c, scrollY - haut(c)])); } catch {}
      if (location.hash) history.replaceState(history.state, "", location.pathname + location.search); };
    const revenir = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      const ancre = location.hash.slice(1);
      if (CHAPITRES.includes(ancre)) { sauterA(haut(ancre)); dernier = scrollY; noter(); return; }
      if (scrollY < 2) return;
      try { const [c, d] = JSON.parse(sessionStorage.getItem(PLACE) ?? "[]"); if (c) { sauterA(haut(c) + d); dernier = scrollY; } } catch {}
      calmeDepuis = performance.now();
    }));
    // les images se chargent dès que la page est prête, avant qu'on arrive dessus
    const charger = window.setTimeout(() => document.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((i) => { i.loading = "eager"; }), 2500);
    if (document.readyState === "complete") revenir(); else addEventListener("load", revenir, { once: true });
    const boucle = (t: number) => {
      lenis.raf(t);
      const y = scrollY;
      if (Math.abs(y - dernier) > 0.4) { sens = Math.sign(y - dernier); calmeDepuis = t; } dernier = y;
      // arrêt entre deux chapitres : on termine le mouvement, pour ne jamais rester sur la couture
      if (!doigt && !defil.guide && calmeDepuis && t - calmeDepuis > 130) {
        calmeDepuis = 0;
        for (const c of CHAPITRES.slice(1)) {
          const top = haut(c), p = borne(1 - (top - y) / innerHeight);
          if (p > 0.015 && p < 0.985) { 
            // parti du bord d'un chapitre, un seul cran de molette suffit ; sinon on tolère un léger dépassement
            const seuil = Math.abs(repos - (sens > 0 ? top - innerHeight : top)) < 4 ? 0.05 : 0.2;
            const avance = sens > 0 ? p > seuil : p > 1 - seuil; allerA(avance ? top : top - innerHeight, 0.55 + 0.75 * (avance ? 1 - p : p)); break; }
        }
        if (!defil.guide) { noter(); repos = y; }
      }
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    // la main reprend toujours le dessus sur un mouvement guidé
    const reprendre = () => { defil.guide = false; };
    const pose = () => { doigt = true; reprendre(); }, leve = () => { doigt = false; calmeDepuis = performance.now(); };
    addEventListener("wheel", reprendre, { passive: true }); addEventListener("touchstart", pose, { passive: true }); addEventListener("touchend", leve, { passive: true }); addEventListener("touchcancel", leve, { passive: true });
    const ro = new ResizeObserver(() => { ancien = ""; peindre(); }); ro.observe(document.body);
    return () => {
      cancelAnimationFrame(id); clearTimeout(charger); ro.disconnect(); lenis.destroy(); defil.lenis = null;
      removeEventListener("scroll", peindre); removeEventListener("resize", peindre);
      removeEventListener("wheel", reprendre); removeEventListener("touchstart", pose); removeEventListener("touchend", leve); removeEventListener("touchcancel", leve); removeEventListener("load", revenir);
    };
  }, []);
  return (
    <>
      <div ref={fond} className="fond" style={{ background: DEPART }} aria-hidden="true"><i style={{ background: "#e5a024" }} /><i style={{ background: "#5cc4be" }} /><i /></div>
      <MurZellige />
    </>
  );
}
