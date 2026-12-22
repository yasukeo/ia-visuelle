"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { fr } from "@/lib/donnees";
import { SIGNATURE } from "@/lib/etoile";
import { useVu } from "./Mouvement";

/** Fait passer une mesure de sa valeur sans LoRA à sa valeur avec LoRA. */
export default function Compte({ de, a, n }: { de: number; a: number; n: number }) {
  const ref = useRef<HTMLSpanElement>(null), vu = useVu(ref, 1), calme = useReducedMotion();
  useEffect(() => {
    const el = ref.current!;
    if (calme) { el.textContent = fr(a, n); return; }
    if (!vu) { el.textContent = fr(de, n); return; }
    const c = animate(de, a, { duration: 1.3, delay: 0.25, ease: SIGNATURE, onUpdate: (v) => { el.textContent = fr(v, n); } });
    return () => c.stop();
  }, [vu, calme, de, a, n]);
  return <span ref={ref}>{fr(a, n)}</span>;
}
