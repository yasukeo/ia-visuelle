"use client";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { avancer, borne, defil, glisser, haut, lacher, oublierPlaces, sauterA } from "@/lib/defilement";
import { sommets } from "@/lib/etoile";
import { DEPART, etatFond, rayon, tour } from "@/lib/fond";

const MurZellige = dynamic(() => import("./MurZellige"), { ssr: false });

const PLACE = "place";
const CHAPITRES = ["mur", "probleme", "donnees", "lora", "naissance", "atelier", "resultats", "limites", "equipe"];

export default function Scenographie() {
  const fond = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = fond.current!, etoiles = [...base.children] as HTMLElement[];

    // le mur (WebGL) peint les étoiles ; sans lui, la page les découpe elle-même
    let ancien = "";
    const peindre = () => {
      const w = innerWidth, h = innerHeight, { sol, vers, u } = etatFond(calme), gl = !calme && defil.apres.size > 0;
      const cle = `${sol}${vers}${gl ? "" : u}${w}${h}${gl}`;
      if (cle === ancien) return;
      ancien = cle;
      base.style.background = sol;
      etoiles.forEach((e, i) => {
        const n = gl ? 0 : u[i];
        e.style.visibility = n ? "visible" : "hidden";
        if (!n) return;
        if (i === 2) e.style.background = vers;
        e.style.clipPath = `polygon(${sommets(w / 2, h / 2, rayon(w, h, n), tour(n)).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
      });
    };

    peindre();
    const remesurer = () => { oublierPlaces(); ancien = ""; peindre(); };
    const ro = new ResizeObserver(remesurer); ro.observe(document.body);
    addEventListener("scroll", peindre, { passive: true }); addEventListener("resize", remesurer);
    if (calme) return () => { ro.disconnect(); removeEventListener("scroll", peindre); removeEventListener("resize", remesurer); };

    const lenis = new Lenis({ lerp: 0.095, wheelMultiplier: 0.95 });
    defil.lenis = lenis; defil.y = scrollY; removeEventListener("scroll", peindre);
    let id = 0, sens = 1, calmeDepuis = 0, doigt = false, dernier = scrollY, repos = scrollY, avant = performance.now(), molette = 0;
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
      const dt = Math.min(0.05, Math.max(0.001, (t - avant) / 1000)); avant = t;
      const natif = scrollY; lenis.raf(t);
      const y = avancer(dt) ?? (lenis.isScrolling === "smooth" ? lenis.animatedScroll : natif);
      defil.y = y;
      defil.vitesse += ((y - dernier) / dt - defil.vitesse) * Math.min(1, dt * 30);
      if (Math.abs(y - dernier) > 0.4) { if (t - molette > 400) sens = Math.sign(y - dernier); calmeDepuis = t; } dernier = y;
      // la molette se tait : si l'élan finit entre deux chapitres, le ressort prend le relais sans attendre l'arrêt
      const elan = lenis.isScrolling === "smooth", but = elan ? lenis.targetScroll : y;
      if (!doigt && !defil.guide && t - molette > 110 && (elan || (calmeDepuis && t - calmeDepuis > 110))) {
        if (!elan) calmeDepuis = 0;
        for (const c of CHAPITRES.slice(1)) {
          const top = haut(c), p = borne(1 - (top - but) / innerHeight);
          if (p > 0.015 && p < 0.985) { 
            // parti du bord d'un chapitre, un seul cran de molette suffit ; sinon on tolère un léger dépassement
            const seuil = Math.abs(repos - (sens > 0 ? top - innerHeight : top)) < 4 ? 0.05 : 0.2;
            const avance = sens > 0 ? p > seuil : p > 1 - seuil; glisser(avance ? top : top - innerHeight); break; }
        }
        if (!defil.guide && !elan) { noter(); repos = y; }
      }
      // le mur et la mosaïque se dessinent dans la même image que le défilement
      peindre();
      for (const f of defil.scenes) f(dt);
      for (const f of defil.apres) f(t);
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    // la main reprend toujours le dessus sur un mouvement guidé
    const reprendre = () => lacher();
    const rouler = (e: WheelEvent) => { reprendre(); molette = performance.now(); if (e.deltaY) sens = Math.sign(e.deltaY); };
    const pose = () => { doigt = true; reprendre(); }, leve = () => { doigt = false; calmeDepuis = performance.now(); };
    addEventListener("wheel", rouler, { passive: true }); addEventListener("touchstart", pose, { passive: true }); addEventListener("touchend", leve, { passive: true }); addEventListener("touchcancel", leve, { passive: true });
    return () => {
      cancelAnimationFrame(id); clearTimeout(charger); ro.disconnect(); lenis.destroy(); defil.lenis = null;
      removeEventListener("scroll", peindre); removeEventListener("resize", remesurer);
      removeEventListener("wheel", rouler); removeEventListener("touchstart", pose); removeEventListener("touchend", leve); removeEventListener("touchcancel", leve); removeEventListener("load", revenir);
    };
  }, []);
  return (
    <>
      <div ref={fond} className="fond" style={{ background: DEPART }} aria-hidden="true"><i style={{ background: "#e5a024" }} /><i style={{ background: "#5cc4be" }} /><i /></div>
      <MurZellige />
    </>
  );
}
