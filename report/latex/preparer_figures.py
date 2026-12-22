"""Découpe les planches de results/ en vignettes et prépare les tableaux du rapport LaTeX.

Usage (depuis report/latex) : python preparer_figures.py
Nécessite data/zellige/ (voir data/telecharger.py).
"""
import csv
from collections import defaultdict
from pathlib import Path

import pandas as pd
from PIL import Image

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent.parent
R, F = RACINE / "results", ICI / "figures"
F.mkdir(exist_ok=True)

# planche : (abscisses, ordonnées, côté)
PLANCHES = {
    "03_avant_apres": ([34, 316, 597, 879, 1160, 1441], [36, 320], 274),
    "05_grille_domaine": ([34, 302, 569, 837, 1104], [35, 309, 583], 260),
    "05_grille_transfert": ([34, 302, 569, 837, 1104], [35, 309, 583], 260),
    "05_memorisation": ([50, 316, 582, 848, 1114, 1380], [35, 306], 258),
    "05_intensite": ([34, 303, 571, 840, 1108, 1376], [36, 309, 583], 261),
}
for nom, (xs, ys, c) in PLANCHES.items():
    im = Image.open(R / f"{nom}.jpg").convert("RGB")
    for i, y in enumerate(ys):
        for j, x in enumerate(xs):
            im.crop((x + 1, y + 1, x + c - 1, y + c - 1)).save(F / f"{nom[:2]}_{nom[3:]}_{i}{j}.jpg", quality=93)

# mosaïque des 42 images d'entraînement (14 x 3)
T, m, col = 180, 6, 14
fond = Image.new("RGB", (col * (T + m) - m, 3 * (T + m) - m), "white")
for k in range(42):
    im = Image.open(RACINE / f"data/zellige/train/train_{k + 1:02d}.jpg").resize((T, T), Image.LANCZOS)
    fond.paste(im, (k % col * (T + m), k // col * (T + m)))
fond.save(F / "mosaique.jpg", quality=90)
for n in ("train_12", "train_25", "train_35", "train_21"):
    Image.open(RACINE / f"data/zellige/train/{n}.jpg").save(F / f"{n}.jpg", quality=92)
brut = RACINE / "data/brut/train_12.jpg"       # couverture : CC0, Carlos ZGZ
if brut.exists():
    im = Image.open(brut).convert("RGB")
    w, h = im.size
    im.crop((0, (h - int(w * 0.715)) // 2, w, (h + int(w * 0.715)) // 2)).save(F / "couverture.jpg", quality=92)

# tableau d'évaluation, cases teintées selon la valeur
E = pd.read_csv(R / "evaluation.csv")
cols = [("clip_domaine", 1), ("clip_transfert", 1), ("clip_controle", 1), ("proximite_test", 3), ("copie_moy", 3), ("diversite", 3)]
teinte = {"clip_transfert", "proximite_test", "diversite"}
lignes = []
for _, x in E.iterrows():
    base, choix = x.config == "baseline", x.config == "r64_s500"
    g = (lambda s: rf"\textbf{{{s}}}") if choix else (lambda s: s)
    cells = [r"\multicolumn{2}{l}{Modèle d'origine}"] if base else [g(str(x.rang)), g(str(x.pas))]
    for c, n in cols:
        v = g(f"{x[c]:.{n}f}".replace(".", ","))
        if c in teinte:
            t = (x[c] - E[c].min()) / (E[c].max() - E[c].min())
            v = rf"\cellcolor{{bleu!{round(4 + 38 * t)}}}{v}"
        cells.append(v)
    if x.config in ("r8_s500", "r4_s250", "r16_s250", "r64_s250"):
        lignes.append(r"\midrule")
    lignes.append(" & ".join(cells) + r" \\")
(ICI / "tableau_evaluation.tex").write_text("\n".join(lignes) + "\n", encoding="utf-8")

(ICI / "intensite.csv").write_text((R / "intensite.csv").read_text(encoding="utf-8"), encoding="utf-8")

# crédits photographiques
auteurs = defaultdict(list)
for l in csv.DictReader(open(RACINE / "data/images.csv", encoding="utf-8")):
    a = {"إيان": "Iyan (translittéré)"}.get(l["auteur"], l["auteur"])
    a = a.split(". >15")[0].replace(" († 2023)", "").replace("&", r"\&").replace("_", r"\_")
    auteurs[a, l["licence"].replace("Public domain", "Domaine public")].append(l["fichier"][:-4].replace("train_", "").replace("test_", "T"))
t = [f"{a} & {lic} & {', '.join(v)}" + r" \\" for (a, lic), v in sorted(auteurs.items(), key=lambda z: z[0][0].lower())]
(ICI / "credits.tex").write_text("\n".join(t) + "\n", encoding="utf-8")
print(len(list(F.iterdir())), "figures,", len(t), "lignes de crédits")
