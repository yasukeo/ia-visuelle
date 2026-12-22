"use client";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { duos } from "@/lib/donnees";
import Scene from "./Scene";

export default function Comparateur() {
  const [n, setN] = useState(0);
  const boite = useRef<HTMLDivElement>(null), touche = useRef(false);
  const vu = useInView(boite, { once: true, amount: 0.6 }), calme = useReducedMotion();
  const x = useMotionValue(50), [val, setVal] = useState(50);
  const clip = useMotionTemplate`inset(0 0 0 ${x}%)`, gauche = useMotionTemplate`${x}%`, tour = useTransform(x, [0, 100], [-180, 180]);

  useEffect(() => {
    if (!vu || calme || touche.current) return;
    // un aller-retour montre que la limite se déplace
    const a = animate(x, [50, 88, 12, 50], { duration: 2.8, ease: "easeInOut", delay: 0.4 });
    return () => a.stop();
  }, [vu, calme, x]);

  const d = duos[n];
  return (
    <div className="comparateur">
      <div className="volet" ref={boite}>
        <Scene src={d.avant} alt={`${d.nom} sans LoRA`} />
        <motion.div className="dessus" style={{ clipPath: clip }}><Scene src={d.apres} alt={`${d.nom} avec LoRA`} /></motion.div>
        <motion.div className="limite" style={{ left: gauche }} aria-hidden="true"><motion.i className="khatam" style={{ rotate: tour }} /></motion.div>
        <span className="etiquette g">Sans LoRA</span><span className="etiquette d">Avec LoRA</span>
        <input type="range" min={0} max={100} value={val} aria-label="Position de la limite entre les deux images"
          onPointerDown={() => { touche.current = true; x.stop(); }}
          onChange={(e) => { touche.current = true; x.stop(); setVal(+e.target.value); x.set(+e.target.value); }} />
      </div>
      <div className="choix" role="group" aria-label="Sujet comparé">
        {duos.map((q, i) => <button key={q.nom} aria-pressed={i === n} onClick={() => setN(i)}>{q.nom}</button>)}
      </div>
    </div>
  );
}
