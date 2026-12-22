"""Lecture du mini-jeu et pré-calcul des latents et des embeddings de texte."""
import json

import numpy as np
import torch
from PIL import Image

from .commun import RACINE


def lire(split):
    d = RACINE / "data" / "zellige" / split
    lignes = [json.loads(l) for l in open(d / "metadata.jsonl", encoding="utf-8")]
    return [Image.open(d / l["file_name"]).convert("RGB") for l in lignes], [l["text"] for l in lignes]


def vers_tenseur(images, resolution):
    x = np.stack([np.asarray(im.resize((resolution, resolution))) for im in images])
    return torch.from_numpy(x).permute(0, 3, 1, 2).float() / 127.5 - 1


@torch.no_grad()
def encoder_textes(pipe, textes):
    ids = pipe.tokenizer(textes, padding="max_length", truncation=True,
                         max_length=pipe.tokenizer.model_max_length, return_tensors="pt").input_ids
    return pipe.text_encoder(ids.to(pipe.device))[0].float()


@torch.no_grad()
def encoder_images(pipe, images, resolution, miroir=False):
    """Paramètres (moyenne, écart-type) des latents ; le VAE tourne en float32 pour éviter les NaN en fp16."""
    x = vers_tenseur(images, resolution)
    if miroir:
        x = torch.cat([x, x.flip(-1)])
    type_vae = pipe.vae.dtype
    pipe.vae.to(torch.float32)
    moy, ect = [], []
    for b in x.split(2):
        d = pipe.vae.encode(b.to(pipe.device)).latent_dist
        moy.append(d.mean)
        ect.append(d.std)
    pipe.vae.to(type_vae)
    return torch.cat(moy), torch.cat(ect)
