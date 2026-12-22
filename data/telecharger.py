"""Télécharge et prépare le mini-jeu « zellige » décrit dans data/images.csv.

Usage : python data/telecharger.py
Produit data/zellige/{train,test}/*.jpg (512 x 512) et un metadata.jsonl par dossier.
Une seule connexion, avec pauses et respect de Retry-After : c'est la limite de débit
de Wikimedia qui fixe la durée. Le script reprend là où il s'est arrêté.
"""
import csv
import io
import json
import sys
import time
from pathlib import Path

import requests
from PIL import Image, ImageOps

ICI = Path(__file__).resolve().parent
TAILLE = 512


def recadrer(im, spec):
    """spec = 'cx;cy;zoom' : centre relatif du carré et côté relatif au petit côté."""
    cx, cy, z = map(float, spec.split(";"))
    w, h = im.size
    c = int(min(w, h) * z)
    x = min(max(int(cx * w - c / 2), 0), w - c)
    y = min(max(int(cy * h - c / 2), 0), h - c)
    return im.crop((x, y, x + c, y + c)).resize((TAILLE, TAILLE), Image.LANCZOS)


def telecharger(session, url, essais=6):
    for _ in range(essais):
        r = session.get(url, timeout=30)
        if r.status_code == 429:
            time.sleep(int(r.headers.get("Retry-After") or 10) + 1)
            continue
        r.raise_for_status()
        return r.content
    raise RuntimeError(f"limite de débit persistante : {url}")


def main():
    lignes = list(csv.DictReader(open(ICI / "images.csv", encoding="utf-8")))
    session = requests.Session()
    session.headers["User-Agent"] = "LoRADatasetBuilder/1.0 (student research script) python-requests"
    brut = ICI / "brut"
    brut.mkdir(exist_ok=True)
    meta = {"train": [], "test": []}
    for l in lignes:
        source = brut / l["fichier"]
        cible = ICI / "zellige" / l["split"] / l["fichier"]
        cible.parent.mkdir(parents=True, exist_ok=True)
        if not cible.exists() or source.exists():
            if not source.exists():
                source.write_bytes(telecharger(session, l["url_image"]))
                time.sleep(0.3)
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(source.read_bytes()))).convert("RGB")
            recadrer(im, l["recadrage"]).save(cible, quality=95)
        meta[l["split"]].append({"file_name": l["fichier"], "text": l["legende"]})
    for split, m in meta.items():
        with open(ICI / "zellige" / split / "metadata.jsonl", "w", encoding="utf-8") as f:
            f.writelines(json.dumps(x, ensure_ascii=False) + "\n" for x in m)
        print(f"{split} : {len(m)} images")


if __name__ == "__main__":
    sys.exit(main())
