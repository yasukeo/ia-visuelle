"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { lisse } from "@/lib/defilement";
import { sujets } from "@/lib/donnees";

/** Chapitre épinglé : le défilement fait naître l'image. Les tesselles sont dessinées par lib/mosaique3d. */
export default function Naissance() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: entree } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const { scrollYProgress: q } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const { scrollYProgress: sortie } = useScroll({ target: ref, offset: ["end end", "end start"] });
  const o1 = useTransform(() => lisse(0.62, 0.95, entree.get()) * (1 - lisse(0.06, 0.2, q.get()))), e1 = useTransform(() => 0.9 + 0.1 * lisse(0.5, 1, entree.get()) - 0.25 * lisse(0.06, 0.22, q.get()));
  const o2 = useTransform(() => lisse(0.33, 0.41, q.get()) * (1 - lisse(0.56, 0.62, q.get()))), y2 = useTransform(() => 18 * (1 - lisse(0.33, 0.43, q.get())) - 14 * lisse(0.56, 0.62, q.get()));
  const o3 = useTransform(() => lisse(0.68, 0.77, q.get()) * (1 - lisse(0.02, 0.2, sortie.get()))), y3 = useTransform(() => 18 * (1 - lisse(0.68, 0.79, q.get())));
  return (
    <section id="naissance" ref={ref} className="nuit naissance">
      <div className="plateau">
        <motion.div className="bruit" style={{ opacity: o1, scale: e1 }}><h2 className="titre">Tout part du bruit.</h2><p>Faites défiler : l&apos;image va naître.</p></motion.div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="naissance-image" src={sujets[0].grille!["64_500"]} alt="Théière décorée de zellige, générée par notre modèle" width={512} height={512} loading="lazy" />
        <motion.p className="replique" style={{ opacity: o2, y: y2 }}>Notre LoRA y pose du zellige.</motion.p>
        <motion.p className="replique" style={{ opacity: o3, y: y3 }}>Une phrase, et l&apos;image apparaît.<small>Mise en scène : le vrai modèle part d&apos;un bruit aléatoire, pas de tesselles.</small></motion.p>
      </div>
    </section>
  );
}
