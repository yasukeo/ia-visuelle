"""Mesures : respect du texte (CLIP), proximité au domaine, copie et diversité (DINOv2)."""
import torch
import torch.nn.functional as F
from transformers import AutoImageProcessor, AutoModel, CLIPModel, CLIPProcessor

from .commun import appareil, config


def _tenseur(s):
    # selon la version de transformers, get_*_features renvoie un tenseur ou un objet
    return s if torch.is_tensor(s) else s.pooler_output


class Mesures:
    def __init__(self):
        clip, dino = config()["modele_clip"], config()["modele_dino"]
        self.dev = appareil()
        self.clip = CLIPModel.from_pretrained(clip).to(self.dev).eval()
        self.clip_proc = CLIPProcessor.from_pretrained(clip)
        self.dino = AutoModel.from_pretrained(dino).to(self.dev).eval()
        self.dino_proc = AutoImageProcessor.from_pretrained(dino)

    @torch.no_grad()
    def texte_image(self, images, prompt):
        """Similarité CLIP moyenne (x100) entre les images et leur prompt."""
        e = self.clip_proc(text=[prompt], images=images, return_tensors="pt", padding=True, truncation=True).to(self.dev)
        i = F.normalize(_tenseur(self.clip.get_image_features(pixel_values=e.pixel_values)), dim=-1)
        t = F.normalize(_tenseur(self.clip.get_text_features(input_ids=e.input_ids, attention_mask=e.attention_mask)), dim=-1)
        return 100 * (i @ t.T).mean().item()

    @torch.no_grad()
    def traits(self, images):
        sortie = []
        for i in range(0, len(images), 16):
            e = self.dino_proc(images=images[i:i + 16], return_tensors="pt").to(self.dev)
            sortie.append(F.normalize(self.dino(**e).last_hidden_state[:, 0], dim=-1))
        return torch.cat(sortie)

    def evaluer(self, jeu, prompts, ref_train, ref_test):
        """Résume un jeu généré. ref_* : traits DINOv2 des vraies images."""
        r = {}
        for fam, groupes in jeu.items():
            r[f"clip_{fam}"] = sum(self.texte_image(g, p) for g, p in zip(groupes, prompts[fam])) / len(groupes)
        dom = [self.traits(g) for g in jeu["domaine"]]
        tout = torch.cat(dom)
        r["proximite_test"] = (tout @ ref_test.T).mean().item()
        r["proximite_train"] = (tout @ ref_train.T).mean().item()
        # copie : similarité à l'image d'entraînement la plus proche
        plus_proche = (tout @ ref_train.T).max(1).values
        r["copie_moy"], r["copie_max"] = plus_proche.mean().item(), plus_proche.max().item()
        # diversité : 1 - similarité moyenne entre images d'un même prompt
        div = []
        for f in dom:
            m = len(f)
            if m > 1:
                div.append(1 - ((f @ f.T).sum().item() - m) / (m * (m - 1)))
        r["diversite"] = sum(div) / len(div) if div else 0.0
        return r
