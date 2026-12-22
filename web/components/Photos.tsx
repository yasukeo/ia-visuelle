"use client";
import { motion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { useRef } from "react";

type Photo = { src: string; split: string; legende: string; auteur: string; licence: string };

function Rangee({ photos, sens, avance }: { photos: Photo[]; sens: 1 | -1; avance: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const x = useTransform(avance, [0, 1], sens === 1 ? ["2%", "-34%"] : ["-34%", "2%"]);
  // les photos penchent avec la vitesse du défilement, puis se redressent
  const skewX = useSpring(useTransform(useVelocity(avance), [-1.2, 0, 1.2], [7 * sens, 0, -7 * sens]), { stiffness: 220, damping: 30 });
  return (
    <motion.ul className="rangee" style={{ x, skewX }}>
      {photos.map((p) => (
        <li key={p.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.src} alt={p.legende} width={360} height={360} loading="lazy" />
          <span><q lang="en">{p.legende}</q>{p.auteur}, {p.licence}</span>
        </li>
      ))}
    </motion.ul>
  );
}

export default function Photos({ photos }: { photos: Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <div className="photos" ref={ref}>
      <Rangee photos={photos.slice(0, 25)} sens={1} avance={scrollYProgress} />
      <Rangee photos={photos.slice(25)} sens={-1} avance={scrollYProgress} />
      <p className="cadre legende">Chaque photo est décrite à la main, en anglais, la langue du modèle. Survolez-en une pour lire sa description.</p>
    </div>
  );
}
