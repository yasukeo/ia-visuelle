"use client";
import { useRef } from "react";
import { borne, dansChapitre, hauteur, lisse, part, sortie } from "@/lib/defilement";
import { sujets } from "@/lib/donnees";
import { useDefile } from "./Mouvement";

/** Chapitre épinglé : le défilement fait naître l'image. Les tesselles sont dessinées par lib/mosaique3d. */
export default function Naissance() {
  const un = useRef<HTMLDivElement>(null), deux = useRef<HTMLParagraphElement>(null), trois = useRef<HTMLParagraphElement>(null), avant = useRef("");
  useDefile((_, calme) => {
    if (calme) return;
    const a = part("naissance"), s = sortie("naissance"), q = borne(dansChapitre("naissance") / (hauteur("naissance") - innerHeight)), cle = `${a} ${q} ${s}`;
    if (cle === avant.current) return;
    avant.current = cle;
    const poser = (e: HTMLElement | null, o: number, t: string) => { if (e) { e.style.opacity = String(o); e.style.transform = t; } };
    poser(un.current, lisse(0.62, 0.95, a) * (1 - lisse(0.06, 0.2, q)), `scale(${0.9 + 0.1 * lisse(0.5, 1, a) - 0.25 * lisse(0.06, 0.22, q)})`);
    poser(deux.current, lisse(0.33, 0.41, q) * (1 - lisse(0.56, 0.62, q)), `translate3d(0,${18 * (1 - lisse(0.33, 0.43, q)) - 14 * lisse(0.56, 0.62, q)}px,0)`);
    poser(trois.current, lisse(0.68, 0.77, q) * (1 - lisse(0.02, 0.2, s)), `translate3d(0,${18 * (1 - lisse(0.68, 0.79, q))}px,0)`);
  });
  const cache = { opacity: 0 };
  return (
    <section id="naissance" className="nuit naissance">
      <div className="plateau">
        <div ref={un} className="bruit" style={cache}><h2 className="titre">Tout part du bruit.</h2><p>Faites défiler : l&apos;image va naître.</p></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="naissance-image" src={sujets[0].grille!["64_500"]} alt="Théière décorée de zellige, générée par notre modèle" width={512} height={512} loading="lazy" />
        <p ref={deux} className="replique" style={cache}>Notre LoRA y pose du zellige.</p>
        <p ref={trois} className="replique" style={cache}>Une phrase, et l&apos;image apparaît.<small>Mise en scène : le vrai modèle part d&apos;un bruit aléatoire, pas de tesselles.</small></p>
      </div>
    </section>
  );
}
