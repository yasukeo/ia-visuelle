"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { fr } from "@/lib/donnees";
import motif from "@/lib/motif.json";

const COTE = 640; // une couche d'attention de 640 × 640 poids
const RANGS = [
  { r: 4, params: 0.8, mo: 3.2 }, { r: 8, params: 1.59, mo: 6.4 }, { r: 16, params: 3.19, mo: 12.8 }, { r: 64, params: 12.75, mo: 51.1 },
];
const TEINTES: Record<string, [string, string]> = { petale: ["#f3f7f5", "#e6eeeb"], pointe: ["#1f49c4", "#3fb8b4"], centre: ["#e5a024", "#0e8f6e"], eclat: ["#0c1633", "#0c1633"], croix: ["#0e8f6e", "#e5a024"] };
const U = 62; // une maille = 149,7 unités, deux mailles couvrent la couche
const ressort = { type: "spring", stiffness: 170, damping: 24 } as const;

export default function Rang() {
  const [i, setI] = useState(3), [branche, setBranche] = useState(false);
  const { r, params, mo } = RANGS[i], e = Math.max(1.5, (r / COTE) * 300);
  return (
    <div className="rang">
      <figure>
        <svg viewBox="0 0 720 340" role="img" aria-label={`Une couche de 640 par 640 poids, figée, plus le produit de deux matrices fines de rang ${r}`}>
          <defs><pattern id="gel" width="15" height="15" patternUnits="userSpaceOnUse"><rect width="13.5" height="13.5" rx="1" fill="#c9d6ee" /></pattern>
            {[0, 1].map((c) => (
              <g key={c} id={`maille${c}`}>
                {motif.tesselles.map((t, k) => <polygon key={k} fill={TEINTES[t.t][c]} stroke="#1437a6" strokeWidth={1.6} points={t.p.map(([x, y]) => `${((t.c[0] + x) * U).toFixed(1)},${((t.c[1] + y) * U).toFixed(1)}`).join(" ")} />)}
              </g>
            ))}
          </defs>
          <rect x="0" y="20" width="300" height="300" rx="10" fill="url(#gel)" />
          <text x="150" y="182" className="lettre" textAnchor="middle">W</text>
          <motion.text x="340" y="180" className="signe" textAnchor="middle" initial={false} animate={{ opacity: branche ? 0 : 1 }}>+</motion.text>
          <clipPath id="couche"><rect x="0" y="20" width="300" height="300" rx="10" /></clipPath>
          {/* une fois branchée, la LoRA pose son style sur la couche */}
          <g clipPath="url(#couche)" className={`mailles ${branche ? "pose" : ""}`}>
            {Array.from({ length: 9 }, (_, k) => [k % 3, Math.floor(k / 3)]).map(([i, j]) => <g key={`${i}${j}`} transform={`translate(${i * 149.7 + 0.3} ${20 + j * 149.7 + 0.3})`}><use href={`#maille${(i + j) % 2}`} style={{ transitionDelay: branche ? `${200 + (i + j) * 75}ms` : "0ms" }} /></g>)}
          </g>
          <motion.rect rx={3} fill="#e5a024" style={{ mixBlendMode: "multiply" }} initial={false} animate={branche ? { x: 0, y: 20, width: 300, height: 300, opacity: 0 } : { x: 380, y: 20, width: e, height: 300, opacity: 1 }} transition={ressort} />
          <motion.rect rx={3} fill="#0e8f6e" style={{ mixBlendMode: "multiply" }} initial={false} animate={branche ? { x: 0, y: 20, width: 300, height: 300, opacity: 0 } : { x: 394 + e, y: 20, width: 290, height: e, opacity: 1 }} transition={{ ...ressort, delay: 0.07 }} />
          <motion.g initial={false} animate={{ x: 394 + e, opacity: branche ? 0 : 1 }} transition={ressort}>
            <motion.g initial={false} animate={{ y: 20 + e }} transition={ressort}><text x="145" y="34" className="petit" textAnchor="middle">A</text></motion.g>
            <text x="14" y="182" className="petit">B</text>
          </motion.g>
          <motion.g initial={false} animate={{ opacity: branche ? 1 : 0, x: branche ? 0 : 40 }} transition={ressort}>
            <text x="340" y="160" className="petit">W + BA</text>
            <text x="340" y="196" className="petite-note">Le style est là, W n'a pas bougé.</text>
          </motion.g>
        </svg>
        <figcaption>À l&apos;échelle, pour une couche de 640 × 640 poids. En bleu pâle, ce qui est figé. En miel et en vert, tout ce qu&apos;on apprend.</figcaption>
      </figure>
      <div>
        <p className="chapo">LoRA laisse les 860 millions de poids intacts. À côté, elle apprend deux matrices très fines. Leur épaisseur s&apos;appelle le rang.</p>
        <div className="segments" role="group" aria-label="Rang de la LoRA">
          {RANGS.map((q, k) => (
            <button key={q.r} aria-pressed={k === i} onClick={() => setI(k)}>
              {k === i ? <motion.i layoutId="rang" className="pastille" transition={ressort} /> : null}<span>{q.r}</span>
            </button>
          ))}
        </div>
        <dl className="faits" aria-live="polite">
          <div><dt>Poids appris</dt><dd>{fr(params, 2)} M</dd></div>
          <div><dt>Part du modèle</dt><dd>{fr((params / 859.5) * 100, 2)} %</dd></div>
          <div><dt>Fichier à partager</dt><dd>{fr(mo)} Mo</dd></div>
        </dl>
        <button className="bouton bleu" aria-pressed={branche} onClick={() => setBranche(!branche)}>{branche ? "Débrancher la LoRA" : "Brancher la LoRA"}</button>
        <p className="legende">Une fois débranchée, le modèle redevient exactement ce qu&apos;il était.</p>
      </div>
    </div>
  );
}
