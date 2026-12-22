"use client";
import { motion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { SIGNATURE } from "@/lib/etoile";

const MurZellige = dynamic(() => import("./MurZellige"), { ssr: false });
const entree = (delay: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease: SIGNATURE } });
const TITRE = "Apprendre le zellige à une machine";

export default function Hero() {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, 130]), opacity = useTransform(scrollY, [80, 560], [1, 0]);
  let n = 0;
  return (
    <section id="mur" className="hero cobalt">
      <MurZellige />
      <motion.div className="hero-texte" style={{ y, opacity }}>
        <motion.p className="arabe" lang="ar" dir="rtl" initial={{ clipPath: "inset(-20% 0% -30% 100%)" }} animate={{ clipPath: "inset(-20% 0% -30% 0%)" }} transition={{ duration: 1.1, delay: 0.15, ease: SIGNATURE }}>زليج</motion.p>
        <h1 aria-label={TITRE}>
          {TITRE.split(" ").map((mot, i) => (
            <span key={i} aria-hidden="true"><span className="mot">
              {[...mot].map((l, j) => (
                <motion.span key={j} className="lettre-h" initial={{ opacity: 0, y: "0.7em", rotate: j % 2 ? 14 : -12 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.95, delay: 0.25 + n++ * 0.018, ease: SIGNATURE }}>{l}</motion.span>
              ))}
            </span>{" "}</span>
          ))}
        </h1>
        <motion.p className="chapo" {...entree(0.75)}>
          Avec 42 photos et 97 secondes d&apos;entraînement, nous avons rapproché les images de Stable Diffusion du vrai zellige marocain.
        </motion.p>
        <motion.div className="actions" {...entree(0.9)}>
          <a className="bouton plein" href="#atelier">Essayer l&apos;atelier</a>
          <a className="bouton" href="/rapport.pdf">Lire le rapport</a>
        </motion.div>
        <motion.p className="indice" {...entree(4.4)}>Touchez le mur, il répond.</motion.p>
      </motion.div>
    </section>
  );
}
