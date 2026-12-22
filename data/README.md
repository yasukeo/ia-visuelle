# Fiche des données

- **Contenu :** 50 photographies de zellige marocain, 512 × 512 : motifs, sols, fontaines, murs et portes.
- **Source :** Wikimedia Commons, principalement la catégorie *Zellij in Morocco*. 398 fichiers recensés, 276 après filtre (JPEG, petit côté ≥ 900 px, licence CC ou domaine public), 50 retenus un par un.
- **Découpage :** 42 entraînement, 8 test, fixé dans `images.csv`.
- **Exclusions :** personnes au premier plan, sépultures, filigranes, reproductions de livres, vues quasi identiques.
- **Légendes :** rédigées image par image en anglais (langue de l'encodeur CLIP), toutes au format `moroccan zellige, <description>`.
- **Préparation :** recadrage carré (`recadrage` = centre x ; centre y ; zoom) puis réduction à 512 × 512.

## Limites connues
- Forte présence de Fès et Marrakech ; plusieurs images viennent d'un même monument (médersa Ben Youssef, palais Badi), y compris entre entraînement et test. Le test mesure donc une généralisation à de nouvelles **vues**, pas toujours à de nouveaux **lieux**. Le notebook 01 chiffre cette proximité.
- 8 images de test : les écarts faibles ne sont pas concluants.
