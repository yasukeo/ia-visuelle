"use client";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { evaluation, fr, intensites, mesuresIntensite, pas, rangs, sujets, type Mesures, type Sujet } from "@/lib/donnees";
import { CREUX, sommets } from "@/lib/etoile";
import { Titre } from "./Mouvement";
import Scene, { charger } from "./Scene";

const EnDirect = dynamic(() => import("./EnDirect"), { ssr: false });
type Mode = "entrainement" | "intensite" | "debruitage";
const MODES: Record<Mode, string> = { entrainement: "Entraînement", intensite: "Intensité", debruitage: "Débruitage" };
const ressort = { type: "spring", stiffness: 260, damping: 28 } as const;

const possibles = (s: Sujet) => (Object.keys(MODES) as Mode[]).filter((m) => (m === "entrainement" ? s.grille : m === "intensite" ? s.intensite : s.debruitage));

function commentaire(mode: Mode, k: number, rang: number, s: Sujet) {
  if (mode === "debruitage") return "L'image sort du bruit, un pas de débruitage après l'autre.";
  if (mode === "intensite") {
    const v = intensites[k];
    return v === 0 ? "La LoRA est coupée : c'est le modèle d'origine." : v < 0.75 ? "Le style s'invite sans tout recouvrir." : v <= 1 ? "Le réglage normal, celui de l'entraînement." : "Au-delà de 1, le style prend le dessus.";
  }
  if (k === 0) return "Le modèle d'origine, avant tout entraînement.";
  if (s.famille === "controle") return "Le prompt ne parle pas de zellige : l'image ne devrait presque pas bouger.";
  const p = pas[k - 1];
  return p === 250 ? "Le style commence à se poser." : p === 500 ? (rang === 64 ? "Le réglage que nous avons retenu." : "Le motif est en place.") : p === 1000 ? "L'erreur sur les photos jamais vues reste basse." : "Trop longtemps : l'erreur sur les photos jamais vues remonte.";
}

function Jauge({ nom, aide, v, ref0, min, max, n }: { nom: string; aide: string; v: number; ref0: number; min: number; max: number; n: number }) {
  const pc = (x: number) => Math.max(0, Math.min(100, ((x - min) / (max - min)) * 100));
  return (
    <div className="jauge">
      <span title={aide}>{nom}</span><b>{fr(v, n)}</b>
      <div><motion.i initial={false} animate={{ scaleX: pc(v) / 100 }} transition={ressort} /><em style={{ left: `${pc(ref0)}%` }} /></div>
    </div>
  );
}

export default function Atelier() {
  const [is, setIs] = useState(0), [mode, setMode] = useState<Mode>("entrainement");
  const [rang, setRang] = useState(64), [k, setK] = useState(2), [origine, setOrigine] = useState(false), [joue, setJoue] = useState(false);
  const [direct, setDirect] = useState<string | null>(null);
  const boite = useRef<HTMLElement>(null), proche = useInView(boite, { once: true, margin: "600px" });
  const s = sujets[is], calme = useReducedMotion();
  // l'atelier s'ouvre par une étoile qui grandit avec le défilement
  const { scrollYProgress } = useScroll({ target: boite, offset: ["start end", "start start"] });
  const clipPath = useTransform(scrollYProgress, (p) => {
    const el = boite.current;
    if (!el || calme || p >= 0.985) return "none";
    const w = el.offsetWidth, h = el.offsetHeight, cy = innerHeight * 0.42, R = Math.hypot(w / 2, Math.max(cy, h - cy)) / CREUX;
    return `polygon(${sommets(w / 2, cy, R * Math.pow(Math.max(0, (p - 0.1) / 0.875), 2.1), (1 - p) * 1.1).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
  });
  const pencher = (e: React.PointerEvent<HTMLDivElement>) => {
    if (calme || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, st = e.currentTarget.style;
    st.setProperty("--ry", `${(x - 0.5) * 9}deg`); st.setProperty("--rx", `${(0.5 - y) * 9}deg`); st.setProperty("--gx", `${x * 100}%`); st.setProperty("--gy", `${y * 100}%`);
  };

  const crans = mode === "entrainement" ? [0, ...pas] : mode === "intensite" ? intensites : s.debruitage!.map((_, i) => i);
  const image = (i: number) => (mode === "entrainement" ? s.grille![i === 0 ? "base" : `${rang}_${pas[i - 1]}`] : mode === "intensite" ? s.intensite![i] : s.debruitage![i]);
  const m: Mesures = mode === "entrainement" ? (k === 0 ? evaluation.base : evaluation[`${rang}_${pas[k - 1]}`]) : mode === "intensite" ? mesuresIntensite[k] : evaluation["64_500"];
  const base = evaluation.base, clip = `clip_${s.famille}` as "clip_domaine" | "clip_transfert" | "clip_controle";
  const src = image(origine && mode !== "debruitage" ? 0 : k);

  // les images voisines sont chargées avant qu'on les demande
  useEffect(() => { if (proche) crans.forEach((_, i) => void charger(image(i)).catch(() => {})); }, [proche, is, mode, rang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!joue) return;
    if (k >= crans.length - 1) { setJoue(false); return; }
    const id = setTimeout(() => setK(k + 1), mode === "debruitage" ? 260 : 1250);
    return () => clearTimeout(id);
  }, [joue, k, crans.length, mode]);
  useEffect(() => { setDirect(new URLSearchParams(location.search).get("live") ?? process.env.NEXT_PUBLIC_LIVE_URL ?? null); }, []);

  const poserMode = (x: Mode, sujet = s) => { setMode(x); setJoue(false); setOrigine(false); setK(x === "entrainement" ? 2 : x === "intensite" ? 4 : sujet.debruitage!.length - 1); };
  const poserSujet = (i: number) => { const n = sujets[i], dispo = possibles(n); setIs(i); setOrigine(false); if (!dispo.includes(mode)) poserMode(dispo[0], n); };
  const unite = mode === "entrainement" ? "Étapes d'entraînement" : mode === "intensite" ? "Intensité de la LoRA" : "Pas de débruitage";
  const dire = (i: number) => (mode === "intensite" ? fr(crans[i], 2) : String(crans[i]));

  return (
    <motion.section id="atelier" className="nuit" ref={boite} style={{ clipPath }}>
      <div className="cadre">
        <Titre>L&apos;atelier</Titre>
        <div className="etabli">
          <div className="vue" onPointerMove={pencher} onPointerLeave={(e) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); }}>
            <Scene src={src} doux={mode !== "debruitage"} alt={`${s.nom}, ${origine ? "sans LoRA" : `${unite.toLowerCase()} : ${dire(k)}${mode === "entrainement" ? `, rang ${rang}` : ""}`}`} />
            <p className="prompt" lang="en">{s.prompt}</p>
          </div>
          <div className="reglages">
            <div className="vignettes" role="group" aria-label="Image demandée">
              {sujets.map((q, i) => (
                <button key={q.id} aria-pressed={i === is} onClick={() => poserSujet(i)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.grille?.["64_500"] ?? q.intensite![4]} alt="" width={88} height={88} loading="lazy" /><span>{q.nom}</span>
                </button>
              ))}
            </div>
            {possibles(s).length > 1 ? (
              <div className="ligne"><span>Faire varier</span>
                <div className="segments" role="group" aria-label="Réglage à faire varier">
                  {possibles(s).map((x) => <button key={x} aria-pressed={x === mode} onClick={() => poserMode(x)}>{x === mode ? <motion.i layoutId="mode" className="pastille" transition={ressort} /> : null}<span>{MODES[x]}</span></button>)}
                </div>
              </div>
            ) : null}
            {mode === "entrainement" ? (
              <div className="ligne"><span>Rang</span>
                <div className="segments" role="group" aria-label="Rang de la LoRA">
                  {rangs.map((r) => <button key={r} aria-pressed={r === rang} onClick={() => setRang(r)}>{r === rang ? <motion.i layoutId="rang-atelier" className="pastille" transition={ressort} /> : null}<span>{r}</span></button>)}
                </div>
              </div>
            ) : null}
            <div className="crans">
              <div className="crans-tete"><span>{unite}</span><b>{dire(k)}</b></div>
              <div className="piste">
                <motion.i className="rempli" initial={false} animate={{ scaleX: k / (crans.length - 1) }} transition={ressort} />
                {mode === "debruitage" ? null : crans.map((_, i) => <i key={i} className={`cran ${i <= k ? "atteint" : ""}`} style={{ left: `${(i / (crans.length - 1)) * 100}%` }} />)}
                <motion.i className="curseur khatam" initial={false} animate={{ left: `${(k / (crans.length - 1)) * 100}%`, rotate: k * 45 }} transition={ressort} />
                <input type="range" min={0} max={crans.length - 1} step={1} value={k} aria-label={unite} aria-valuetext={dire(k)} onChange={(e) => { setJoue(false); setOrigine(false); setK(+e.target.value); }} />
              </div>
              <p className="commentaire" aria-live="polite">{commentaire(mode, k, rang, s)}</p>
            </div>
            <div className="actions">
              <button className="bouton plein" onClick={() => { setOrigine(false); if (joue) setJoue(false); else { if (k >= crans.length - 1) setK(0); setJoue(true); } }}>{joue ? "Pause" : "Dérouler"}</button>
              {mode === "debruitage" ? null : <button className="bouton" aria-pressed={origine} onClick={() => { setJoue(false); setOrigine(!origine); }}>{origine ? "Remettre la LoRA" : "Voir sans LoRA"}</button>}
            </div>
            <div className="jauges">
              <Jauge nom="Respect du texte" aide="Score CLIP moyen de cette famille de prompts" v={m[clip]} ref0={base[clip]} min={24} max={33} n={1} />
              <Jauge nom="Proximité du vrai zellige" aide="Similarité DINOv2 avec les photos de test" v={m.proximite_test} ref0={base.proximite_test} min={0.25} max={0.45} n={2} />
              <Jauge nom="Diversité" aide="Différence moyenne entre images d'un même prompt" v={m.diversite} ref0={base.diversite} min={0.15} max={0.5} n={2} />
              <p>Moyennes de nos tests, pas de cette image. Le trait clair marque le modèle d&apos;origine.</p>
            </div>
          </div>
        </div>
        {direct ? <EnDirect adresse={direct} /> : null}
      </div>
    </motion.section>
  );
}
