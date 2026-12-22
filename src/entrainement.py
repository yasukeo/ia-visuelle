"""Entraînement d'une LoRA sur l'attention du U-Net de Stable Diffusion."""
import json
import time

import torch
import torch.nn.functional as F
from diffusers import DDPMScheduler, StableDiffusionPipeline
from diffusers.training_utils import cast_training_params
from diffusers.utils import convert_state_dict_to_diffusers
from peft import LoraConfig
from peft.utils import get_peft_model_state_dict

from .commun import LORAS, appareil, pic_vram
from .donnees import encoder_images, encoder_textes, lire

CIBLES = ["to_q", "to_k", "to_v", "to_out.0"]


@torch.no_grad()
def perte_fixe(unet, sched, moy, textes, repetitions=8):
    """Perte de débruitage à bruits et instants fixés : comparable entre paliers et entre rangs."""
    g = torch.Generator().manual_seed(1234)
    T = sched.config.num_train_timesteps
    total = 0.0
    for r in range(repetitions):
        # instants répartis sur [0, T) : un par tranche de l'échelle de bruit
        t = torch.randint(r * T // repetitions, (r + 1) * T // repetitions, (len(moy),), generator=g).to(moy.device)
        bruit = torch.randn(moy.shape, generator=g).to(moy.device)
        xt = sched.add_noise(moy, bruit, t)
        for i in range(0, len(moy), 4):
            s = slice(i, i + 4)
            with torch.autocast(moy.device.type, dtype=torch.float16, enabled=moy.device.type == "cuda"):
                p = unet(xt[s], t[s], textes[s]).sample
            total += F.mse_loss(p.float(), bruit[s], reduction="sum").item()
    return total / (repetitions * moy.numel())


def entrainer(pipe, cfg, rang, paliers, nom=None):
    """Entraîne une LoRA de rang donné et sauvegarde un point de contrôle à chaque palier.

    Une seule exécution de max(paliers) pas fournit tous les paliers : ils partagent
    donc la même trajectoire, ce qui isole l'effet du nombre d'étapes.
    """
    nom = nom or f"r{rang}"
    journal = LORAS / f"{nom}.json"
    if journal.exists():
        fait = json.loads(journal.read_text(encoding="utf-8"))
        if all(str(p) in fait["points"] for p in paliers):
            print(f"{nom} : déjà entraînée")
            return fait

    ent, dev = cfg["entrainement"], appareil()
    torch.manual_seed(cfg["graine"])
    sched = DDPMScheduler.from_config(pipe.scheduler.config)
    k = pipe.vae.config.scaling_factor

    images, legendes = lire("train")
    moy, ect = encoder_images(pipe, images, cfg["resolution"], miroir=ent["miroir"])
    textes = encoder_textes(pipe, legendes)
    textes = textes.repeat(len(moy) // len(textes), 1, 1)
    vide = encoder_textes(pipe, [""])
    images_t, legendes_t = lire("test")
    moy_t, _ = encoder_images(pipe, images_t, cfg["resolution"])
    textes_t = encoder_textes(pipe, legendes_t)
    n = len(images)

    unet = pipe.unet
    unet.requires_grad_(False)
    unet.add_adapter(LoraConfig(r=rang, lora_alpha=rang, init_lora_weights="gaussian", target_modules=CIBLES))
    cast_training_params(unet, dtype=torch.float32)
    params = [p for p in unet.parameters() if p.requires_grad]
    opt = torch.optim.AdamW(params, lr=ent["lr"], weight_decay=1e-2)
    chauffe = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / ent["warmup"]))
    amp = dev.type == "cuda"
    scaler = torch.amp.GradScaler(dev.type, enabled=amp)

    def evaluer(pas):
        unet.eval()
        r = {"pas": pas, "perte_train": perte_fixe(unet, sched, moy[:n] * k, textes[:n]),
             "perte_test": perte_fixe(unet, sched, moy_t * k, textes_t)}
        unet.train()
        return r

    if amp:
        torch.cuda.reset_peak_memory_stats()
    courbe, pertes, points = [evaluer(0)], [], {}
    unet.train()
    duree, debut, ordre = 0.0, time.perf_counter(), []
    for pas in range(1, max(paliers) + 1):
        if len(ordre) < ent["batch"]:
            ordre += torch.randperm(len(moy)).tolist()
        idx, ordre = ordre[:ent["batch"]], ordre[ent["batch"]:]
        x0 = (moy[idx] + ect[idx] * torch.randn_like(ect[idx])) * k
        c = textes[idx].clone()
        c[torch.rand(len(idx)) < ent["abandon_legende"]] = vide[0]
        bruit = torch.randn_like(x0)
        t = torch.randint(0, sched.config.num_train_timesteps, (len(idx),), device=dev)
        with torch.autocast(dev.type, dtype=torch.float16, enabled=amp):
            pred = unet(sched.add_noise(x0, bruit, t), t, c).sample
        perte = F.mse_loss(pred.float(), bruit)
        scaler.scale(perte).backward()
        scaler.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(params, 1.0)
        scaler.step(opt)
        scaler.update()
        chauffe.step()
        opt.zero_grad(set_to_none=True)
        pertes.append(perte.item())

        if pas in paliers:
            if amp:
                torch.cuda.synchronize()
            duree += time.perf_counter() - debut
            dossier = LORAS / f"{nom}_s{pas}"
            etat = convert_state_dict_to_diffusers(get_peft_model_state_dict(unet))
            StableDiffusionPipeline.save_lora_weights(dossier, unet_lora_layers=etat, safe_serialization=True)
            courbe.append(evaluer(pas))
            points[pas] = {"dossier": dossier.name, "duree_s": duree,
                           "taille_mo": sum(f.stat().st_size for f in dossier.iterdir()) / 1e6}
            print(f"{nom} pas {pas:5d} | {duree:6.0f} s | train {courbe[-1]['perte_train']:.4f} | test {courbe[-1]['perte_test']:.4f}")
            debut = time.perf_counter()

    infos = {"nom": nom, "rang": rang, "parametres": sum(p.numel() for p in params), "vram_go": pic_vram(),
             "courbe": courbe, "pertes": pertes, "points": points}
    unet.delete_adapters(unet.active_adapters())
    unet.eval()
    LORAS.mkdir(exist_ok=True)
    journal.write_text(json.dumps(infos), encoding="utf-8")
    return json.loads(journal.read_text(encoding="utf-8"))
