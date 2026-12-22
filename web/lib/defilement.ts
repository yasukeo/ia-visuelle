import type Lenis from "lenis";

/** Défilement partagé : une seule instance, créée par <Scenographie>. Absente si l'animation est réduite. */
export const defil: { lenis: Lenis | null; guide: boolean; y: number; vitesse: number; scenes: Set<(dt: number) => void>; apres: Set<(ms: number) => void> } = { lenis: null, guide: false, y: 0, vitesse: 0, scenes: new Set(), apres: new Set() };
/* À chaque image, <Scenographie> lit la position une seule fois (`y`), puis appelle `scenes` (page) et `apres` (WebGL).
   Relire scrollY après une écriture obligerait le navigateur à refaire la mise en page. */

/** Ressort sans rebond : il reprend la vitesse en cours, donc aucun arrêt visible avant de rejoindre un chapitre. */
let ressort: { y: number; v: number; but: number; w: number } | null = null;
export function glisser(but: number, w = 4.6) {
  const x = defil.y - but; let v = defil.vitesse;
  if (v * x < 0) v = Math.sign(v) * Math.min(Math.abs(v), w * Math.abs(x)); // jamais de dépassement
  ressort = { y: defil.y, v, but, w }; defil.guide = true;
}
export function lacher() { ressort = null; defil.guide = false; }
export function avancer(dt: number) {
  const r = ressort; if (!r) return null;
  const x = r.y - r.but, e = Math.exp(-r.w * dt), k = (r.v + r.w * x) * dt;
  r.v = (r.v - r.w * k) * e; r.y = r.but + (x + k) * e;
  const fini = Math.abs(r.y - r.but) < 0.4 && Math.abs(r.v) < 12;
  const y = fini ? r.but : r.y;
  sauterA(y);
  if (fini) lacher();
  return y;
}

/** Positions des chapitres, mesurées seulement quand la page change de taille. */
const places = new Map<string, [haut: number, hauteur: number]>();
let H = 0; // hauteur de l'écran, relue seulement quand elle change
export const oublierPlaces = () => { places.clear(); H = innerHeight; };
const place = (id: string) => { let p = places.get(id); if (!p) { p = [haut(id), document.getElementById(id)?.offsetHeight ?? 0]; places.set(id, p); } return p; };
const ici = () => (defil.lenis ? defil.y : scrollY);
/** Avancée de l'entrée d'un chapitre : 0 quand il touche le bas de l'écran, 1 quand il en atteint le haut. */
export const part = (id: string) => borne(1 - (place(id)[0] - ici()) / (H || innerHeight));
/** Sortie d'un chapitre : 0 tant que son bas est à l'écran, 1 quand il a disparu. */
export const sortie = (id: string) => { const [h, t] = place(id); const e = H || innerHeight; return borne((ici() + e - h - t) / e); };
export const hauteur = (id: string) => place(id)[1];
export const dansChapitre = (id: string) => ici() - place(id)[0];

const doux = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Le film de la naissance se déroule à vitesse presque constante. */
export const film = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

export function allerA(y: number, duree = 1.5, courbe = doux) {
  const l = defil.lenis;
  if (!l) { scrollTo({ top: y, behavior: "instant" }); return; }
  ressort = null; defil.guide = true;
  l.scrollTo(y, { duration: duree, easing: courbe, force: true, onComplete: () => { defil.guide = false; } });
}
export function sauterA(y: number) {
  if (defil.lenis) defil.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: "instant" });
}
export const haut = (id: string) => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : 0; };
export const borne = (t: number) => Math.max(0, Math.min(1, t));
export const lisse = (a: number, b: number, t: number) => { const u = borne((t - a) / (b - a)); return u * u * (3 - 2 * u); };
