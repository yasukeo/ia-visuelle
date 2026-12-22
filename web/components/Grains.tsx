"use client";
import { useEffect, useRef } from "react";
import { borne } from "@/lib/defilement";
import { sommets } from "@/lib/etoile";

const COLONNES = 28, ECART = 3, MARGE = 8, TOTAL = 398, LIGNES = Math.ceil(TOTAL / COLONNES);
type Etat = [taille: number, angle: number, r: number, v: number, b: number];
const Q = Math.PI / 4;
const TROUVEE: Etat = [1, 0, 157, 178, 223], ECARTEE: Etat = [0.28, 2 * Q, 185, 197, 218];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const doux = (t: number) => 1 - Math.pow(1 - t, 4);

/** Les 398 photos, une étoile chacune, dessinées sur une seule toile pour ne jamais ralentir le défilement. */
export default function Grains({ ordre, etape, gardees, calme }: { ordre: number[]; etape: number; gardees: number; calme: boolean }) {
  const toile = useRef<HTMLCanvasElement>(null), etats = useRef<Etat[]>([]);
  useEffect(() => {
    const c = toile.current!, x = c.getContext("2d")!, css = getComputedStyle(c);
    const apprise: Etat = [1.12, Q, ...hex(css.getPropertyValue("--vif").trim())], examen: Etat = [1.3, 3 * Q, ...hex(css.getPropertyValue("--miel").trim())];
    const vise = (o: number) => (o >= gardees ? ECARTEE : etape === 3 && o < 8 ? examen : etape >= 2 ? apprise : TROUVEE);
    const depart = ordre.map((o, i) => etats.current[i] ?? TROUVEE);
    let id = 0;
    const dessiner = (ms: number) => {
      const l = c.parentElement!.clientWidth, pas = (l + ECART) / COLONNES, R = (pas - ECART) / 2, h = LIGNES * pas - ECART, d = Math.min(devicePixelRatio, 2);
      const W = Math.round((l + 2 * MARGE) * d), H = Math.round((h + 2 * MARGE) * d);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = `${l + 2 * MARGE}px`; c.style.height = `${h + 2 * MARGE}px`; }
      x.setTransform(d, 0, 0, d, MARGE * d, MARGE * d); x.clearRect(-MARGE, -MARGE, W, H);
      ordre.forEach((o, i) => {
        const a = depart[i], b = vise(o), t = ms - (o % 40) * 14, u = doux(borne(t / 800)), k = borne(t / 500);
        const e = a.map((v, j) => v + (b[j] - v) * (j < 2 ? u : k)) as Etat;
        etats.current[i] = e;
        x.fillStyle = `rgb(${e[2]} ${e[3]} ${e[4]})`; x.beginPath();
        for (const [px, py] of sommets((i % COLONNES) * pas + R, Math.floor(i / COLONNES) * pas + R, R * e[0], e[1])) x.lineTo(px, py);
        x.fill();
      });
    };
    if (calme) dessiner(1e5);
    else { const t0 = performance.now(), f = (t: number) => { dessiner(Math.max(0, t - t0)); if (t - t0 < 1400) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); }
    let premiere = true; const taille = new ResizeObserver(() => { if (premiere) premiere = false; else { cancelAnimationFrame(id); dessiner(1e5); } });
    taille.observe(c.parentElement!);
    return () => { cancelAnimationFrame(id); taille.disconnect(); };
  }, [ordre, etape, gardees, calme]);
  return <canvas ref={toile} />;
}
