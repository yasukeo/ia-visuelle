"use client";
import { MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";

const doux = [0.16, 1, 0.3, 1] as const;

export default function Mouvement({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Titre de chapitre : les mots se posent l'un après l'autre, comme des tesselles. */
export function Titre({ children }: { children: string }) {
  return (
    <motion.h2 className="titre" initial="cache" whileInView="pose" viewport={{ once: true, amount: 0.5 }} transition={{ staggerChildren: 0.055 }}>
      {children.split(" ").map((mot, i) => (
        <span key={i}><motion.span className="mot" variants={{ cache: { opacity: 0, y: "0.5em", rotate: 5 }, pose: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.75, ease: doux } } }}>{mot}</motion.span>{" "}</span>
      ))}
    </motion.h2>
  );
}

export function Monte({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: doux, delay: 0.12 }}>
      {children}
    </motion.div>
  );
}
