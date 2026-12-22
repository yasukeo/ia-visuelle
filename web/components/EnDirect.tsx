"use client";
import { useState, type FormEvent } from "react";
import { fr } from "@/lib/donnees";

/** N'accepte que des serveurs Gradio : Colab (gradio.live), Hugging Face ou la machine locale. */
function serveur(adresse: string) {
  try {
    const u = new URL(adresse);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    return local || (u.protocol === "https:" && /\.(gradio\.live|hf\.space)$/.test(u.hostname)) ? u.origin : null;
  } catch { return null; }
}

export default function EnDirect({ adresse }: { adresse: string }) {
  const url = serveur(adresse);
  const [texte, setTexte] = useState("a teapot decorated with moroccan zellige"), [force, setForce] = useState(1), [graine, setGraine] = useState(0);
  const [etat, setEtat] = useState<"repos" | "calcul" | "erreur">("repos"), [images, setImages] = useState<string[]>([]);
  if (!url) return <p className="direct-erreur">L&apos;adresse du paramètre « live » n&apos;est pas un serveur de démo reconnu. Copiez le lien en gradio.live affiché par Colab.</p>;
  const generer = async (e: FormEvent) => {
    e.preventDefault(); setEtat("calcul");
    try {
      const { Client } = await import("@gradio/client");
      const c = await Client.connect(url);
      const r = await c.predict("/comparer", { prompt: texte, lora: "r64_s500", intensite: force, graine });
      setImages((r.data as { url: string }[]).map((f) => f.url)); setEtat("repos");
    } catch { setEtat("erreur"); }
  };
  return (
    <form className="direct" onSubmit={generer}>
      <h3>Générer en direct</h3>
      <div className="direct-champs">
        <label className="large">Votre image, en anglais<input required maxLength={200} value={texte} onChange={(e) => setTexte(e.target.value)} /></label>
        <label>Intensité : {fr(force, 2)}<input type="range" min={0} max={1.5} step={0.05} value={force} onChange={(e) => setForce(+e.target.value)} /></label>
        <label>Graine<input type="number" min={0} value={graine} onChange={(e) => setGraine(Math.max(0, Math.trunc(+e.target.value)))} /></label>
        <button className="bouton plein" disabled={etat === "calcul"}>{etat === "calcul" ? "Génération…" : "Générer"}</button>
      </div>
      {etat === "erreur" ? <p role="alert">Le serveur de démo ne répond pas. Vérifiez que le notebook Colab tourne encore, puis relancez.</p> : null}
      {images.length ? <div className={`paire ${etat === "calcul" ? "attend" : ""}`}>{images.map((u, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <figure key={i}><img src={u} alt={`${texte}, ${i ? "avec" : "sans"} LoRA`} /><figcaption>{i ? "Avec LoRA" : "Sans LoRA"}</figcaption></figure>
      ))}</div> : null}
    </form>
  );
}
