/** Lien entre l'atelier (DOM) et la mosaïque (WebGL). Ce fichier n'importe pas three : il reste léger. */
export const mosaique: { moteur: null | { montrer(src: string, doux: boolean): void }; image: string } = { moteur: null, image: "" };

export function annoncer(src: string, doux: boolean) {
  mosaique.image = src;
  mosaique.moteur?.montrer(src, doux);
}
