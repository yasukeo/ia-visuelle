"use client";
import { useRef } from "react";
import { borne, dansChapitre, defil, hauteur, part, sortie } from "@/lib/defilement";
import { useDefile } from "./Mouvement";

type Photo = { src: string; split: string; legende: string; auteur: string; licence: string };

function Rangee({ photos, sens }: { photos: Photo[]; sens: 1 | -1 }) {
  const ref = useRef<HTMLUListElement>(null), pente = useRef(0);
  useDefile((dt, calme) => {
    const e = ref.current, a = part("donnees"), b = sortie("donnees");
    if (!e || calme || a === 0 || b === 1) return;
    // les photos glissent en sens opposés et penchent avec la vitesse du défilement
    const t = borne((dansChapitre("donnees") + innerHeight) / (hauteur("donnees") + innerHeight)), x = sens === 1 ? 2 - 36 * t : -34 + 36 * t;
    pente.current += (Math.max(-6, Math.min(6, defil.vitesse / 420)) * -sens - pente.current) * (1 - Math.exp(-dt * 9));
    e.style.transform = `translate3d(${x.toFixed(3)}%,0,0) skewX(${Math.abs(pente.current) < 0.02 ? 0 : pente.current.toFixed(3)}deg)`;
  });
  return (
    <ul ref={ref} className="rangee">
      {photos.map((p) => (
        <li key={p.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.src} alt={p.legende} width={360} height={360} loading="lazy" />
          <span><q lang="en">{p.legende}</q>{p.auteur}, {p.licence}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Photos({ photos }: { photos: Photo[] }) {
  return (
    <div className="photos">
      <Rangee photos={photos.slice(0, 25)} sens={1} />
      <Rangee photos={photos.slice(25)} sens={-1} />
      <p className="cadre legende">Chaque photo est décrite à la main, en anglais, la langue du modèle. Survolez-en une pour lire sa description.</p>
    </div>
  );
}
