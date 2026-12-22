"""Génération reproductible, avec ou sans LoRA, à intensité réglable."""
import torch

from .commun import LORAS


def activer(pipe, dossier=None, intensite=1.0):
    """Charge la LoRA `dossier` (ou aucune si None) et règle son intensité."""
    pipe.unload_lora_weights()
    if dossier is not None and intensite != 0:
        pipe.load_lora_weights(LORAS / dossier, adapter_name="zellige")
        pipe.set_adapters(["zellige"], [float(intensite)])


@torch.no_grad()
def generer(pipe, prompt, cfg, n=1, graine=0, lot=4):
    """n images ; l'image i dépend seulement de graine + i, donc les modèles sont comparés à bruit égal."""
    g, sortie = cfg["generation"], []
    for i in range(0, n, lot):
        m = min(lot, n - i)
        gens = [torch.Generator("cpu").manual_seed(graine + i + j) for j in range(m)]
        sortie += pipe([prompt] * m, num_inference_steps=g["pas"], guidance_scale=g["guidance"],
                       height=cfg["resolution"], width=cfg["resolution"], generator=gens).images
    return sortie


def generer_jeu(pipe, prompts, cfg):
    """{famille: [[images du prompt 0], [images du prompt 1], ...]}"""
    n = cfg["generation"]["images_par_prompt"]
    return {fam: [generer(pipe, p, cfg, n=n, graine=100 * k) for k, p in enumerate(ps)] for fam, ps in prompts.items()}
