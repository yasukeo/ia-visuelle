"use client";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { chemin } from "@/lib/etoile";
import { useVu } from "./Mouvement";
import { evaluation, fr, pertes, rangs } from "@/lib/donnees";

const L = 340, H = 250, G = 40, D = 12, HAUT = 14, BAS = 34, PAS = [0, 250, 500, 1000, 2000];
const bas = Math.floor(Math.min(...pertes.map((p) => Math.min(p.train, p.test))));
const X = (p: number) => G + (p / 2000) * (L - G - D), Y = (v: number) => HAUT + ((0.5 - v) / (0.5 - bas)) * (H - HAUT - BAS);
const grille = Array.from({ length: Math.floor(-bas / 2) + 1 }, (_, i) => -2 * i);
const trace = (pts: number[][]) => pts.map(([a, b], i) => `${i ? "L" : "M"}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("");

export default function Courbes() {
  const [vise, setVise] = useState<number | null>(null), ref = useRef<HTMLDivElement>(null), vu = useVu(ref, 0.35);
  return (
    <figure className="courbes">
      <figcaption>
        <span>Évolution de l&apos;erreur, en % du départ</span>
        <span className="cle"><i style={{ background: "#c47a00" }} />Photos d&apos;entraînement</span>
        <span className="cle"><i style={{ background: "#1f49c4" }} />Photos jamais vues</span>
      </figcaption>
      <div className="trois" ref={ref}>
        {rangs.map((r) => {
          const s = pertes.filter((p) => p.rang === r), min = s.reduce((a, b) => (b.test < a.test ? b : a));
          const pt = vise === null ? null : s.find((p) => p.pas === vise)!;
          return (
            <div key={r} className="panneau">
              <h3>Rang {r}</h3>
              <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={`Rang ${r} : l'erreur de test est la plus basse à ${min.pas} étapes (${fr(min.test, 2)} %), puis remonte.`}
                onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(), p = (((e.clientX - b.left) / b.width) * L - G) / (L - G - D) * 2000; setVise(PAS.reduce((a, c) => (Math.abs(c - p) < Math.abs(a - p) ? c : a))); }}
                onPointerLeave={() => setVise(null)}>
                {grille.map((v) => <g key={v}><line x1={G} x2={L - D} y1={Y(v)} y2={Y(v)} className={v ? "g" : "g zero"} /><text x={G - 7} y={Y(v) + 4} textAnchor="end">{fr(v, 0)}</text></g>)}
                {[0, 500, 1000, 2000].map((p) => <text key={p} x={X(p)} y={H - 12} textAnchor={p === 2000 ? "end" : "middle"}>{p}</text>)}
                {pt ? <line x1={X(pt.pas)} x2={X(pt.pas)} y1={HAUT} y2={H - BAS} className="viseur" /> : null}
                {(["train", "test"] as const).map((k) => (
                  <motion.path key={k} d={trace(s.map((p) => [p.pas, p[k]]))} fill="none" stroke={k === "train" ? "#c47a00" : "#1f49c4"} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round"
                    initial={{ pathLength: 0 }} animate={{ pathLength: vu ? 1 : 0 }} transition={{ duration: 1.6, ease: "easeInOut", delay: k === "test" ? 0.5 : 0 }} />
                ))}
                <g transform={`translate(${X(min.pas).toFixed(1)} ${Y(min.test).toFixed(1)})`}>
                  <motion.path d={chemin(0, 0, 9)} fill="#1f49c4" stroke="#fff" strokeWidth={2} strokeLinejoin="round" initial={{ scale: 0, rotate: -135 }} animate={vu ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -135 }} transition={{ type: "spring", stiffness: 210, damping: 15, delay: 1.7 }} />
                </g>
                <text x={X(min.pas)} y={Y(min.test) + 23} textAnchor="middle" className="note">meilleur point</text>
                {pt ? <><circle cx={X(pt.pas)} cy={Y(pt.train)} r={4.5} fill="#c47a00" stroke="#fff" strokeWidth={2} /><circle cx={X(pt.pas)} cy={Y(pt.test)} r={4.5} fill="#1f49c4" stroke="#fff" strokeWidth={2} /></> : null}
              </svg>
              <p className="lecture">{pt ? <>{pt.pas} étapes : <b>{fr(pt.train, 2)} %</b> vues, <b>{fr(pt.test, 2)} %</b> jamais vues</> : <>Au mieux à {min.pas} étapes</>}</p>
            </div>
          );
        })}
      </div>
      <details>
        <summary>Voir toutes les mesures</summary>
        <div className="defile"><table className="complet">
          <thead><tr><th scope="col">Réglage</th><th scope="col">Zellige</th><th scope="col">Transfert</th><th scope="col">Sans rapport</th><th scope="col">Proximité</th><th scope="col">Diversité</th></tr></thead>
          <tbody>{Object.entries(evaluation).map(([k, m]) => (
            <tr key={k} className={k === "64_500" ? "retenue" : ""}><th scope="row">{k === "base" ? "Sans LoRA" : `Rang ${k.replace("_", ", ")} étapes`}</th><td>{fr(m.clip_domaine)}</td><td>{fr(m.clip_transfert)}</td><td>{fr(m.clip_controle)}</td><td>{fr(m.proximite_test, 2)}</td><td>{fr(m.diversite, 2)}</td></tr>
          ))}</tbody>
        </table></div>
      </details>
    </figure>
  );
}
