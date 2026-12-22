# Site du projet

Next.js, React, three.js (mur de tesselles, présent du début à la fin), Motion (animations) et Lenis (défilement continu, réglé dans `components/Scenographie.tsx`). Toutes les pages sont statiques.

La naissance de l'image et les changements de l'atelier sont dessinés par `lib/mosaique3d.ts` (une tesselle = un morceau de l'image). Le son, éteint par défaut, est synthétisé dans `lib/son.ts` : aucun fichier audio.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # vérification avant mise en ligne
```

## Présenter
Flèches gauche et droite, ou une télécommande de diapositives : chapitre précédent ou suivant. « Présenter » passe en plein écran.

## Images en haute définition
Exécuter `notebooks/07_galerie_web.ipynb` sur Colab, puis :
```bash
python scripts/preparer_assets.py chemin/vers/galerie_web.zip
```
Sans archive, le script reprend les vignettes de `results/`, moins nettes.

## Génération en direct
Lancer la démo sur Colab (dernière cellule du notebook 07), puis ouvrir le site avec `?live=https://xxxx.gradio.live`. Le panneau apparaît sous l'atelier. Pour une adresse permanente, définir `NEXT_PUBLIC_LIVE_URL`. Seuls gradio.live, hf.space et la machine locale sont acceptés.

## Mettre en ligne sur Vercel
Importer le dépôt et choisir `web` comme *Root Directory*. Aucun autre réglage.
