"use client";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";

/** Le défilement rapproche l'image : de loin tout va bien, de près la géométrie se défait. */
export default function Loupe({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 0.55"] });
  const scale = useSpring(useTransform(scrollYProgress, [0.25, 1], [1, 2.1]), { stiffness: 90, damping: 24 });
  return <div ref={ref}><motion.img src={src} alt={alt} loading="lazy" style={{ scale }} /></div>;
}
