/** Khatam : étoile à huit branches, union de deux carrés. Rayon creux / rayon pointe = 0,765. */
export const CREUX = 0.7654;
export function sommets(cx: number, cy: number, r: number, tour = 0) {
  return Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 + tour - Math.PI / 2, q = i % 2 ? r * CREUX : r;
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q] as const;
  });
}
export const chemin = (cx: number, cy: number, r: number, tour = 0) => `M${sommets(cx, cy, r, tour).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

/** Constantes de mouvement du site : une courbe signature, trois durées (secondes). */
export const SIGNATURE = [0.16, 1, 0.3, 1] as const;
export const DUREE = { bref: 0.15, normal: 0.45, ample: 0.9 };
