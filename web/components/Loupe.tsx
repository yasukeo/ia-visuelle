"use client";
import { useRef } from "react";
import { lisse, part } from "@/lib/defilement";
import { useDefile } from "./Mouvement";

/** Le défilement rapproche l'image : de loin tout va bien, de près la géométrie se défait. */
export default function Loupe({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLImageElement>(null), z = useRef(1);
  useDefile((dt, calme) => {
    const but = calme ? 2.1 : 1 + 1.1 * lisse(0.45, 1, part("limites"));
    if (!ref.current || Math.abs(but - z.current) < 0.0005) return;
    z.current = calme ? but : z.current + (but - z.current) * (1 - Math.exp(-dt * 3.2));
    ref.current.style.transform = `scale(${z.current.toFixed(4)})`;
  });
  // eslint-disable-next-line @next/next/no-img-element
  return <div><img ref={ref} src={src} alt={alt} loading="lazy" /></div>;
}
