"""Prépare les images et les données du site à partir du dépôt.

Usage (depuis web/) :
    python scripts/preparer_assets.py                    # images découpées dans results/
    python scripts/preparer_assets.py galerie_web.zip    # images 512 px du notebook 07
"""
import csv
import io
import json
import shutil
import sys
import zipfile
from pathlib import Path

import pandas as pd
from PIL import Image

WEB = Path(__file__).resolve().parent.parent
DEPOT = WEB.parent
RES, GAL, PHO = DEPOT / "results", WEB / "public/galerie", WEB / "public/photos"
RANGS, PAS = [4, 16, 64], [250, 500, 1000, 2000]
NOMS = {
    "domaine": ["Rosace", "Fontaine", "Sol", "Porte"],
    "transfert": ["Théière", "Guitare", "Cuisine", "Chat"],
    "controle": ["Voiture", "Montagne", "Fruits", "Phare"],
}
prompts = json.loads((DEPOT / "configs/prompts.json").read_text(encoding="utf-8"))
intensites = json.loads((DEPOT / "configs/experiences.json").read_text(encoding="utf-8"))["intensites"]


def ecrire(im, nom, taille=512, q=86):
    f = GAL / nom
    im.convert("RGB").resize((taille, taille), Image.LANCZOS).save(f, quality=q, method=6)
    return f"/galerie/{nom}"


def sujet(fam, k):
    return {"id": f"{fam}{k}", "nom": NOMS[fam][k], "famille": fam, "prompt": prompts[fam][k],
            "grille": None, "intensite": None, "debruitage": None}


def depuis_planches():
    """Vignettes de 260 px découpées dans les planches de results/."""
    def case(planche, x, y, c):
        return planche.crop((x + 1, y + 1, x + c - 1, y + c - 1))
    S = {}
    X, Y = [34, 302, 569, 837, 1104], [35, 309, 583]
    for fam, k in (("domaine", 1), ("transfert", 0), ("controle", 0)):
        s, im = sujet(fam, k), Image.open(RES / f"05_grille_{fam}.jpg")
        s["grille"] = {"base": ecrire(case(im, X[0], Y[0], 260), f"{s['id']}_base.webp")}
        for i, r in enumerate(RANGS):
            for j, p in enumerate(PAS):
                s["grille"][f"{r}_{p}"] = ecrire(case(im, X[j + 1], Y[i], 260), f"{s['id']}_r{r}_s{p}.webp")
        S[s["id"]] = s
    im = Image.open(RES / "05_intensite.jpg")
    for i, fam in enumerate(("domaine", "transfert", "controle")):
        s = S.setdefault(f"{fam}0", sujet(fam, 0))
        s["intensite"] = [ecrire(case(im, x, [36, 309, 583][i], 261), f"{s['id']}_i{j}.webp")
                          for j, x in enumerate([34, 303, 571, 840, 1108, 1376])]
    return [S[i] for i in ("transfert0", "domaine1", "domaine0", "controle0")]


def depuis_zip(chemin):
    """Images 512 px : <id>/base, <id>/r{r}_s{p}, <id>/i{j}, <id>/d{j} (.webp)."""
    z = zipfile.ZipFile(chemin)
    noms = set(z.namelist())

    def prendre(n):
        n = f"{n}.webp"
        return ecrire(Image.open(io.BytesIO(z.read(n))), n.replace("/", "_"), q=84) if n in noms else None
    S = []
    for fam in ("transfert", "domaine", "controle"):
        for k in range(4):
            s = sujet(fam, k)
            g = {"base": prendre(f"{s['id']}/base")} | {f"{r}_{p}": prendre(f"{s['id']}/r{r}_s{p}") for r in RANGS for p in PAS}
            s["grille"] = g if all(g.values()) else None
            t = [prendre(f"{s['id']}/i{j}") for j in range(len(intensites))]
            s["intensite"] = t if all(t) else None
            d = [x for j in range(60) if (x := prendre(f"{s['id']}/d{j:02d}"))]
            s["debruitage"] = d or None
            S.append(s)
    return S


for d in (GAL, PHO):
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
sujets = depuis_zip(sys.argv[1]) if len(sys.argv) > 1 else depuis_planches()
# avant / après : LoRA retenue si les images 512 px existent, sinon première LoRA (rang 8)
G = {s["id"]: s for s in sujets}
hd = all(G.get(i, {}).get("grille") for i in ("domaine0", "domaine1", "transfert0", "transfert1"))
im = Image.open(RES / "03_avant_apres.jpg")
duos = []
if hd:
    duos = [{"nom": G[i]["nom"], "avant": G[i]["grille"]["base"], "apres": G[i]["grille"]["64_500"]}
            for i in ("domaine0", "domaine1", "transfert0", "transfert1")]
for x, nom in [] if hd else zip([34, 316, 597, 879], ["Rosace", "Fontaine", "Théière", "Guitare"]):
    a, b = (im.crop((x + 1, y + 1, x + 273, y + 273)) for y in (36, 320))
    cle = nom.lower().replace("é", "e").replace("è", "e")
    duos.append({"nom": nom, "avant": ecrire(a, f"duo_{cle}_a.webp"), "apres": ecrire(b, f"duo_{cle}_b.webp")})
json.dump({"sujets": sujets, "duos": duos, "duosRang": 64 if hd else 8, "rangs": RANGS, "pas": PAS, "intensites": intensites},
          open(WEB / "lib/galerie.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

photos = []
for l in csv.DictReader(open(DEPOT / "data/images.csv", encoding="utf-8")):
    n = l["fichier"].replace(".jpg", ".webp")
    Image.open(DEPOT / "data/zellige" / l["split"] / l["fichier"]).resize((360, 360), Image.LANCZOS).save(PHO / n, quality=80, method=6)
    photos.append({"src": f"/photos/{n}", "split": l["split"], "legende": l["legende"].split(", ", 1)[1], "auteur": l["auteur"].split(". >15")[0],
                   "licence": l["licence"], "urlLicence": l["url_licence"], "page": l["page"]})
json.dump(photos, open(WEB / "lib/photos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

e, i, p, c = (pd.read_csv(RES / f"{f}.csv") for f in ("evaluation", "intensite", "pertes", "cout"))
ev = {("base" if r.config == "baseline" else f"{r.rang}_{r.pas}"): {k: round(float(r[k]), 4) for k in
      ("clip_domaine", "clip_transfert", "clip_controle", "proximite_test", "copie_moy", "diversite")} for _, r in e.iterrows()}
b = p[p.pas == 0].iloc[0]
json.dump({
    "evaluation": ev,
    "intensite": [{k: round(float(r[k]), 4) for k in ("clip_domaine", "clip_transfert", "clip_controle", "proximite_test", "diversite")} for _, r in i.iterrows()],
    "pertes": [{"rang": int(r.rang), "pas": int(r.pas), "train": round(100 * (r.perte_train / b.perte_train - 1), 3),
                "test": round(100 * (r.perte_test / b.perte_test - 1), 3)} for _, r in p.iterrows()],
}, open(WEB / "lib/resultats.json", "w", encoding="utf-8"), indent=1)
shutil.copy(DEPOT / "report/Rapport_LoRA_Zellige_LaTeX.pdf", WEB / "public/rapport.pdf")
print(len(sujets), "sujets,", len(list(GAL.iterdir())), "images de galerie,", len(photos), "photos")
