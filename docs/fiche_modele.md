# Fiche du modèle

- **Base :** `stable-diffusion-v1-5/stable-diffusion-v1-5`, gelée.
- **Adaptation :** LoRA sur les projections `to_q`, `to_k`, `to_v`, `to_out.0` de toutes les attentions du U-Net. Encodeur de texte et VAE inchangés.
- **Entraînement :** AdamW, taux 1e-4, lots de 2, précision mixte fp16, miroir horizontal, 10 % de légendes vides (pour le classifier-free guidance). Rangs 4, 16, 64 ; paliers 250, 500, 1000, 2000 pas.
- **Usage prévu :** exploration visuelle et pédagogie. Prompts en anglais contenant `moroccan zellige`.
- **Hors usage :** documentation patrimoniale, restauration, plan de pose, authentification.
- **Limites :** la diffusion ne garantit ni la symétrie exacte ni la fermeture géométrique des motifs, contrairement à un vrai tracé de zellige ; les inscriptions générées ne sont pas du texte.
- **Version retenue :** rang 64, 500 pas (51 Mo). Rang 16, 500 pas : résultats très proches pour 13 Mo.
- **Performances** (baseline → LoRA retenue) : CLIP transfert 28,8 → 31,3 ; CLIP contrôle 25,2 → 25,6 ; CLIP domaine 29,8 → 28,7 ; proximité au test 0,325 → 0,401 ; diversité 0,43 → 0,28. Détail : `results/evaluation.csv`.
- **Intensité conseillée :** 0,75 à 1.
