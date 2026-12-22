"""Test rapide sur CPU : exécute les notebooks 01 à 05 puis la démo avec des modèles miniatures.

Usage : python tests/test_rapide.py
Vérifie que la chaîne s'exécute de bout en bout ; les images et les scores n'ont ici aucun sens.
Travaille dans une copie temporaire : ni loras/ ni results/ ne sont touchés.
"""
import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

SOURCE = Path(__file__).resolve().parent.parent


def main():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        depot = Path(tmp) / "depot"
        shutil.copytree(SOURCE, depot, ignore=shutil.ignore_patterns("loras", "results", "sorties", "brut", ".git"))
        os.environ.update(LZ_CONFIG=str(depot / "tests/config_rapide.json"), LZ_MAX_PROMPTS="1", PYTHONIOENCODING="utf-8")
        os.chdir(depot)
        sys.path.insert(0, str(depot))
        for nb in sorted((depot / "notebooks").glob("0[1-5]_*.ipynb")):
            t, espace = time.perf_counter(), {"__name__": "__main__"}
            for c in json.loads(nb.read_text(encoding="utf-8"))["cells"]:
                if c["cell_type"] == "code":
                    exec(compile("".join(c["source"]), nb.name, "exec"), espace)
            print(f"[OK] {nb.name} ({time.perf_counter() - t:.0f} s)", flush=True)
        import numpy as np
        from src.commun import config
        from src.generation import activer, generer
        pipe, cfg = espace["pipe"], config()

        def image(lora=None, s=1.0):
            activer(pipe, lora, s)
            return np.asarray(generer(pipe, "test", cfg)[0]).astype(int)
        base = image()
        assert (image("r8_s4", 0) == base).all(), "intensité 0 doit redonner le modèle de base"
        assert (image() == base).all(), "désactiver la LoRA doit redonner le modèle de base"
        print("[OK] LoRA réversible ; écart moyen avec LoRA :", abs(image("r8_s4", 1.0) - base).mean())
        attendus = ["baseline.json", "cout.csv", "pertes.csv", "evaluation.csv", "intensite.csv", "meilleure.json"]
        assert all((depot / "results" / f).exists() for f in attendus)
        from demo.app import construire
        construire()
        print("[OK] démo construite")
        os.chdir(SOURCE)


if __name__ == "__main__":
    main()
