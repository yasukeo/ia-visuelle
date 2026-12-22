import type { Metadata } from "next";
import Link from "next/link";
import photos from "@/lib/photos.json";

export const metadata: Metadata = { title: "Crédits des photos – LoRA zellige" };

export default function Credits() {
  return (
    <main className="clair credits">
      <div className="cadre">
        <Link href="/" className="retour">Retour au projet</Link>
        <h1 className="titre">Merci aux photographes.</h1>
        <p className="chapo">Les 50 photos viennent de Wikimedia Commons. Elles ont été recadrées en carré et réduites.</p>
        <ul>
          {photos.map((p) => (
            <li key={p.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" width={72} height={72} loading="lazy" />
              <div>
                <a href={p.page}>{p.auteur}</a>
                {p.urlLicence ? <a className="lic" href={p.urlLicence}>{p.licence}</a> : <span className="lic">{p.licence}</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
