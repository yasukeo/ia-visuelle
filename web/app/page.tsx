import Atelier from "@/components/Atelier";
import Chapitres from "@/components/Chapitres";
import Compte from "@/components/Compte";
import Comparateur from "@/components/Comparateur";
import Courbes from "@/components/Courbes";
import Hero from "@/components/Hero";
import Loupe from "@/components/Loupe";
import Mouvement, { Chapitre, Monte, Titre } from "@/components/Mouvement";
import Naissance from "@/components/Naissance";
import Photos from "@/components/Photos";
import Rang from "@/components/Rang";
import Scenographie from "@/components/Scenographie";
import Tri from "@/components/Tri";
import photos from "@/lib/photos.json";
import { duos, duosRang, evaluation, fr } from "@/lib/donnees";

const base = evaluation.base, lora = evaluation["64_500"];
const bilan = [
  { nom: "Zellige sur un objet jamais vu", outil: "accord texte-image (CLIP)", a: base.clip_transfert, b: lora.clip_transfert, n: 1, sens: 1, note: "La théière et la guitare portent mieux le motif demandé." },
  { nom: "Images sans rapport", outil: "accord texte-image (CLIP)", a: base.clip_controle, b: lora.clip_controle, n: 1, sens: 0, note: "Une voiture reste une voiture." },
  { nom: "Ressemblance au vrai zellige", outil: "proximité aux photos de test (DINOv2)", a: base.proximite_test, b: lora.proximite_test, n: 2, sens: 1, note: "Les images se rapprochent des photos mises de côté." },
  { nom: "Scènes de zellige", outil: "accord texte-image (CLIP)", a: base.clip_domaine, b: lora.clip_domaine, n: 1, sens: -1, note: "Le détail du prompt est un peu moins suivi." },
  { nom: "Variété des images", outil: "diversité (DINOv2)", a: base.diversite, b: lora.diversite, n: 2, sens: -1, note: "Le prix à payer : les images se ressemblent davantage." },
];
const verdict = { 1: "Mieux", 0: "Stable", [-1]: "Moins bien" } as Record<number, string>;

const limites = [
  ["Seulement 8 images de test", "Les petits écarts entre deux réglages ne prouvent rien. Il faudrait tester sur d'autres lieux."],
  ["Un seul entraînement par réglage", "On ne sait pas combien le hasard pèse dans chaque résultat."],
  ["Une géométrie approximative", "De près, les étoiles perdent des branches et les symétries se brisent. Aucune de nos mesures ne le voit."],
  ["Le geste reste aux artisans", "Ces images sont synthétiques. Elles ne sont ni un document de patrimoine, ni un plan de pose."],
];

export default function Page() {
  return (
    <Mouvement>
      <Scenographie />
      <Chapitres />
      <noscript><style>{".plan, .mot, .plan div { opacity: 1 !important; transform: none !important; }"}</style></noscript>
      <main>
        <Hero />

        <Chapitre id="probleme" className="clair">
          <div className="cadre duo">
            <div>
              <Titre>Même phrase, même hasard. Une seule différence.</Titre>
              <Monte>
                <p className="chapo">On demande la même image deux fois à Stable Diffusion, en partant du même bruit. À gauche, le modèle d&apos;origine. À droite, le même modèle avec notre LoRA.</p>
                <p>Glissez la limite pour comparer. Images produites avec la LoRA de rang {duosRang}, entraînée 500 étapes.</p>
              </Monte>
            </div>
            <Comparateur />
          </div>
        </Chapitre>

        <Chapitre id="donnees" className="clair">
          <div className="cadre">
            <Titre>398 photos trouvées, 50 gardées.</Titre>
            <Tri />
          </div>
          <Photos photos={photos} />
        </Chapitre>

        <Chapitre id="lora" className="clair">
          <div className="cadre">
            <Titre>On ne réécrit pas le modèle. On lui ajoute une fine couche.</Titre>
            <Rang />
          </div>
        </Chapitre>

        <Naissance />

        <Atelier />

        <Chapitre id="resultats" className="clair">
          <div className="cadre">
            <Titre>Au-delà de 1000 étapes, il récite.</Titre>
            <Monte>
              <p className="chapo">L&apos;erreur sur les photos d&apos;entraînement baisse sans fin. Sur les 8 photos jamais montrées, elle finit par remonter un peu : le modèle apprend par cœur. Plus le rang est grand, plus cela arrive tôt.</p>
            </Monte>
            <Courbes />
            <h3 className="sous">Ce que change la LoRA retenue</h3>
            <p className="legende">Rang 64, 500 étapes, 97 secondes d&apos;entraînement. Moyennes sur 16 images par famille de prompts.</p>
            <div className="defile">
              <table className="bilan">
                <thead><tr><th scope="col">Mesure</th><th scope="col">Sans</th><th scope="col">Avec</th><th scope="col">Verdict</th><th scope="col">Ce qu&apos;on voit</th></tr></thead>
                <tbody>
                  {bilan.map((l) => (
                    <tr key={l.nom}>
                      <th scope="row">{l.nom}<small>{l.outil}</small></th>
                      <td className="nb">{fr(l.a, l.n)}</td><td className="nb fort"><Compte de={l.a} a={l.b} n={l.n} /></td>
                      <td><span className={`verdict v${l.sens}`}>{verdict[l.sens]}</span></td>
                      <td>{l.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Chapitre>

        <Chapitre id="limites" className="clair">
          <div className="cadre duo haut">
            <div>
              <Titre>Ce que nos chiffres ne disent pas.</Titre>
              <Monte>
                <figure className="loupe">
                  <Loupe src={duos[0].apres} alt="Gros plan d'une rosace générée : les tesselles bleues et blanches ont des formes irrégulières" />
                  <figcaption className="legende">Notre rosace, vue de près. Aucune étoile n&apos;est régulière.</figcaption>
                </figure>
              </Monte>
            </div>
            <dl className="limites">
              {limites.map(([t, d]) => <Monte key={t}><dt>{t}</dt><dd>{d}</dd></Monte>)}
            </dl>
          </div>
        </Chapitre>
      </main>

      <Chapitre id="equipe" className="hero cobalt" balise="footer">
        <div className="hero-texte">
          <p className="noms"><span>Yasser Etebbai</span><span>Hatim Liq</span></p>
          <p className="chapo">Projet d&apos;IA générative visuelle, classe 5IASD3, EMSI. Encadré par Mohammed El Hassouni.</p>
          <nav className="actions" aria-label="Ressources du projet">
            <a className="bouton plein" href="https://github.com/yasukeo/ia-visuelle">Voir le code</a>
            <a className="bouton" href="/rapport.pdf">Lire le rapport</a>
          </nav>
          <p className="indice"><a href="/credits">Crédits des photos</a></p>
        </div>
      </Chapitre>
    </Mouvement>
  );
}
