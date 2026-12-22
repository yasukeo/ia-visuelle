"use client";
import { useInView } from "motion/react";
import { useRef } from "react";
import motif from "@/lib/motif.json";

const T: Record<string, [string, string]> = { petale: ["#f3f7f5", "#e6eeeb"], pointe: ["#1f49c4", "#3fb8b4"], centre: ["#e5a024", "#0e8f6e"], eclat: ["#0c1633", "#0c1633"], croix: ["#0e8f6e", "#e5a024"] };
const U = 62, M = motif.maille * U, COL = 18, LIG = 4;

/** Le motif de l'accueil, terminé : chaque maille pivote à sa place, du centre vers les bords. */
export default function MurFini() {
  const ref = useRef<SVGSVGElement>(null), vu = useInView(ref, { once: true, amount: 0.35 });
  return (
    <svg ref={ref} className={`mur-fini mailles ${vu ? "pose" : ""}`} aria-hidden="true" width="100%" height="100%" viewBox={`0 0 ${(COL - 1) * M} ${(LIG - 1) * M}`} preserveAspectRatio="xMidYMin slice">
      <defs>
        {[0, 1].map((c) => (
          <g key={c} id={`maille${c}`}>
            {motif.tesselles.map((t, k) => <polygon key={k} fill={T[t.t][c]} stroke="#1437a6" strokeWidth={1.6} points={t.p.map(([x, y]) => `${((t.c[0] + x) * U).toFixed(1)},${((t.c[1] + y) * U).toFixed(1)}`).join(" ")} />)}
          </g>
        ))}
      </defs>
      {Array.from({ length: COL * LIG }, (_, n) => {
        const i = n % COL, j = Math.floor(n / COL);
        return <g key={n} transform={`translate(${(i * M).toFixed(1)} ${(j * M).toFixed(1)})`}><use href={`#maille${(i + j) % 2}`} style={{ transitionDelay: `${Math.round(Math.hypot(i - COL / 2, j * 1.4) * 62)}ms` }} /></g>;
      })}
    </svg>
  );
}
