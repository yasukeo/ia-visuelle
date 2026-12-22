import type { NextConfig } from "next";

const config: NextConfig = {
  // les images sont déjà à la bonne taille : inutile de consommer l'optimiseur
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
};
export default config;
