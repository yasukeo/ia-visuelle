import type Lenis from "lenis";

/** Défilement partagé : une seule instance, créée par <Scenographie>. Absente si l'animation est réduite. */
export const defil: { lenis: Lenis | null; guide: boolean } = { lenis: null, guide: false };

const doux = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Le film de la naissance se déroule à vitesse presque constante. */
export const film = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

export function allerA(y: number, duree = 1.5, courbe = doux) {
  const l = defil.lenis;
  if (!l) { scrollTo({ top: y, behavior: "instant" }); return; }
  defil.guide = true;
  l.scrollTo(y, { duration: duree, easing: courbe, force: true, onComplete: () => { defil.guide = false; } });
}
export function sauterA(y: number) {
  if (defil.lenis) defil.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: "instant" });
}
export const haut = (id: string) => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : 0; };
export const borne = (t: number) => Math.max(0, Math.min(1, t));
export const lisse = (a: number, b: number, t: number) => { const u = borne((t - a) / (b - a)); return u * u * (3 - 2 * u); };
