"""Chemins, configuration et chargement du modèle de base."""
import json
import os
from pathlib import Path

import torch

RACINE = Path(__file__).resolve().parent.parent
RESULTATS = RACINE / "results"
LORAS = RACINE / "loras"            # poids : ignorés par Git


def config():
    cfg = json.loads((RACINE / "configs" / "experiences.json").read_text(encoding="utf-8"))
    # Surcharge utilisée par le test rapide sur CPU (tests/test_rapide.py)
    if os.environ.get("LZ_CONFIG"):
        cfg.update(json.loads(Path(os.environ["LZ_CONFIG"]).read_text(encoding="utf-8")))
    return cfg


def prompts():
    p = json.loads((RACINE / "configs" / "prompts.json").read_text(encoding="utf-8"))
    n = int(os.environ.get("LZ_MAX_PROMPTS", 99))
    return {k: v[:n] for k, v in p.items()}


def appareil():
    return torch.device("cuda" if torch.cuda.is_available() else "cpu")


def dtype():
    return torch.float16 if torch.cuda.is_available() else torch.float32


def limiter_vram(go):
    """Plafonne PyTorch à `go` Go : la contrainte du sujet est imposée, pas supposée."""
    if torch.cuda.is_available():
        total = torch.cuda.get_device_properties(0).total_memory / 2**30
        torch.cuda.set_per_process_memory_fraction(min(1.0, go / total))
        print(f"{torch.cuda.get_device_name(0)} : {total:.1f} Go, plafonné à {min(go, total):.0f} Go")


def pic_vram():
    """Pic de mémoire réservée par PyTorch, en Go."""
    return torch.cuda.max_memory_reserved() / 2**30 if torch.cuda.is_available() else 0.0


def charger_pipeline(cfg=None):
    from diffusers import DPMSolverMultistepScheduler, StableDiffusionPipeline
    cfg = cfg or config()
    options = {"variant": "fp16"} if torch.cuda.is_available() else {}
    pipe = StableDiffusionPipeline.from_pretrained(
        cfg["modele_base"], torch_dtype=dtype(), safety_checker=None,
        requires_safety_checker=False, **options)
    pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
    pipe.set_progress_bar_config(disable=True)
    return pipe.to(appareil())
