# LoRA zellige : adapter un modèle texte-image avec peu de données

**Yasser Etebbai · Hatim Liq** – 5IASD3, EMSI, 2026–2027. Projet 5, IA générative visuelle, encadré par Mohammed El Hassouni.

On spécialise **Stable Diffusion v1.5** sur le **zellige marocain** avec 42 photographies libres de droits, sans réentraîner le modèle : seule une petite adaptation LoRA est apprise.

**Questions étudiées :** quel rang ? combien d'étapes ? à partir de quand la LoRA mémorise-t-elle ses images ? que perd-on sur les prompts sans rapport ?

## Résultats principaux

![Avant et après, première LoRA (rang 8)](results/03_avant_apres.jpg)

| | Baseline | Rang 16, 500 pas | **Rang 64, 500 pas (retenue)** |
|---|---|---|---|
| CLIP, prompts de transfert ↑ | 28,8 | 31,0 | **31,3** |
| CLIP, prompts de contrôle | 25,2 | 25,0 | 25,6 |
| CLIP, prompts du domaine ↑ | 29,8 | 29,0 | 28,7 |
| Proximité aux vraies images de test ↑ | 0,325 | 0,387 | **0,401** |
| Diversité ↑ | 0,43 | 0,36 | 0,28 |
| Durée d'entraînement (GPU L4) | – | 95 s | 97 s |
| Taille du fichier | – | 12,8 Mo | 51,1 Mo |

- **500 à 1000 pas suffisent** : ensuite, la perte remonte sur les images de test.
- **Le rang joue surtout sur la taille du fichier**, presque pas sur la durée ni la mémoire (4,3 à 4,8 Go).
- **Le prix à payer est la diversité.** Avec 8 images de test, les petits écarts ne sont pas concluants.

![Perte sur les images d'entraînement et de test](results/04_pertes.png)

Analyse complète : [rapport](report/Rapport_LoRA_Zellige_LaTeX.pdf). Présentation interactive : **[lora-zellige.vercel.app](https://lora-zellige.vercel.app)**. Soutenance : [PowerPoint](report/Soutenance_LoRA_Zellige.pptx) et [PDF](report/Soutenance_LoRA_Zellige.pdf).

## Lancer

**Sur Google Colab (GPU, 12 Go de VRAM suffisent)** : ouvrir `notebooks/00_tout_lancer_colab.ipynb`, choisir un GPU, tout exécuter.

**En local :**
```bash
pip install -r requirements.txt
python data/telecharger.py       # images Wikimedia Commons -> data/zellige/
jupyter lab notebooks/           # exécuter 01 à 05 dans l'ordre
python -m demo.app               # démonstration
python tests/test_rapide.py      # vérifie toute la chaîne sur CPU avec des modèles miniatures
```

## Site de présentation

`web/` contient un site Next.js : mur de zellige animé, comparaison avant/après, atelier pour explorer les réglages, courbes. Les flèches gauche et droite passent d'un chapitre à l'autre et le bouton « Présenter » passe en plein écran. Voir [web/README.md](web/README.md).

## Organisation

| Dossier | Contenu |
|---|---|
| `notebooks/` | 01 données · 02 baseline · 03 première LoRA · 04 rangs et étapes · 05 évaluation · 06 démo · 07 images du site |
| `src/` | code réutilisable : données, entraînement, génération, mesures, figures |
| `configs/` | paramètres des expériences et prompts d'évaluation |
| `data/` | script de téléchargement, `images.csv` (auteur, licence, légende), fiche des données |
| `results/` | figures et tableaux produits par les notebooks |
| `demo/` | application Gradio avant/après |
| `docs/` | licences, fiche du modèle, réflexion éthique |
| `report/` | rapport final |
| `web/` | site de présentation et de démonstration |

Les poids (`loras/`) et les images ne sont pas versionnés : les notebooks 03 et 04 recréent les poids en 21 minutes environ sur un GPU L4.

Les photographies visibles dans `results/`, les notebooks et le rapport gardent leur licence d'origine : voir [docs/licences.md](docs/licences.md) et `data/images.csv`.
