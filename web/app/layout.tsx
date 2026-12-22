import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Reem_Kufi } from "next/font/google";
import "./globals.css";

const titre = Reem_Kufi({ subsets: ["latin", "arabic"], variable: "--f-titre", display: "swap" });
const texte = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-texte", display: "swap" });

export const metadata: Metadata = {
  title: "Apprendre le zellige à une machine",
  description: "Adapter Stable Diffusion au zellige marocain avec LoRA : 42 photos, 97 secondes d'entraînement, et une démo pour voir ce qui change.",
};
export const viewport: Viewport = { themeColor: "#1437a6" };

export default function Racine({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${titre.variable} ${texte.variable}`}>
      <body>{children}</body>
    </html>
  );
}
