"use client";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

const ETAPES = [
  { n: 398, nom: "Trouvées", texte: "Toutes les photos libres recensées sur Wikimedia Commons." },
  { n: 276, nom: "Filtrées", texte: "On retire les trop petites (moins de 900 pixels) et celles dont la licence n'est pas libre." },
  { n: 50, nom: "Choisies", texte: "Une par une, à l'œil : un zellige net, de face, sans passant devant." },
  { n: 50, nom: "Réparties", texte: "42 pour apprendre, 8 mises de côté pour l'examen. Le modèle ne les voit jamais." },
];

export default function Tri() {
  const ref = useRef<HTMLDivElement>(null), vu = useInView(ref, { once: true, amount: 0.45 }), calme = useReducedMotion();
  const [e, setE] = useState(0), [main, setMain] = useState(false);
  // ordre d'élimination pseudo-aléatoire mais stable entre serveur et client
  const ordre = useMemo(() => {
    const t = Array.from({ length: 398 }, (_, i) => i); let s = 77;
    for (let i = 397; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [t[i], t[j]] = [t[j], t[i]]; }
    const r = new Array<number>(398); t.forEach((v, i) => (r[v] = i)); return r;
  }, []);
  useEffect(() => {
    if (!vu || main || e >= 3) return;
    const id = setTimeout(() => setE((v) => v + 1), calme ? 0 : e ? 2100 : 1100);
    return () => clearTimeout(id);
  }, [vu, e, main, calme]);
  return (
    <div className="tri" ref={ref}>
      <div className="grains" role="img" aria-label={`${ETAPES[e].n} photos : ${ETAPES[e].texte}`}>
        {ordre.map((o, i) => (
          <i key={i} className={o >= ETAPES[e].n ? "non" : e === 3 ? (o < 8 ? "test" : "train") : e === 2 ? "train" : ""} style={{ transitionDelay: `${(o % 40) * 14}ms` }} />
        ))}
      </div>
      <ol className="etapes">
        {ETAPES.map((s, i) => (
          <li key={s.nom} className={i === e ? "actif" : ""}>
            <button onClick={() => { setMain(true); setE(i); }} aria-current={i === e ? "step" : undefined}>
              <b>{i === 3 ? "42 + 8" : s.n}</b><span>{s.nom}</span>
            </button>
            <p>{s.texte}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
