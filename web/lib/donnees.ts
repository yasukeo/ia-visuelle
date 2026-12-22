import galerie from "./galerie.json";
import resultats from "./resultats.json";

export type Sujet = {
  id: string; nom: string; famille: string; prompt: string;
  grille: Record<string, string> | null; intensite: string[] | null; debruitage: string[] | null;
};
export type Mesures = {
  clip_domaine: number; clip_transfert: number; clip_controle: number; proximite_test: number; diversite: number;
};
export const sujets = galerie.sujets as unknown as Sujet[];
export const { duos, duosRang, rangs, pas, intensites } = galerie;
export const evaluation = resultats.evaluation as Record<string, Mesures>;
export const mesuresIntensite = resultats.intensite as Mesures[];
export const pertes = resultats.pertes;

export const fr = (v: number, n = 1) => v.toFixed(n).replace(".", ",").replace("-", "−");
