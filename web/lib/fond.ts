import { CREUX } from "./etoile";
import { borne, part } from "./defilement";

/** La page n'a qu'un seul fond. Il change de couleur à l'entrée de ces chapitres. */
const TEINTES = [["probleme", "#f5f8f7"], ["naissance", "#0c1633"], ["resultats", "#f5f8f7"], ["equipe", "#1437a6"]] as const;
export const DEPART = "#1437a6";

/** Couleur du sol, couleur qui arrive, et taille (0 à 1) des trois étoiles emboîtées. */
export function etatFond(calme = false) {
  let sol: string = DEPART, vers = "", p = 0;
  for (const [id, c] of TEINTES) {
    const q = part(id);
    if (q >= (calme ? 0.5 : 0.84)) sol = c; else { if (q > 0) { vers = c; p = q; } break; }
  }
  return { sol, vers, u: [0, 1, 2].map((i) => (vers && !calme ? borne((p - 0.16 - i * 0.022) / 0.6) : 0)) };
}
export const rayon = (w: number, h: number, u: number) => (Math.hypot(w, h) / 2 / CREUX) * 1.03 * Math.pow(u, 1.7);
export const tour = (u: number) => (1 - u) * 0.9;
