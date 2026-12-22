"""Démo Gradio : même prompt et même graine, avec et sans LoRA.

Usage : python -m demo.app
"""
import json

import gradio as gr

from src.commun import LORAS, RESULTATS, charger_pipeline, config, limiter_vram, prompts
from src.generation import activer, generer


def construire():
    cfg = config()
    limiter_vram(cfg["vram_max_go"])
    pipe = charger_pipeline(cfg)
    choix = sorted(d.name for d in LORAS.iterdir() if d.is_dir()) if LORAS.exists() else []
    if not choix:
        raise SystemExit("Aucune LoRA dans loras/ : lancer d'abord les notebooks 03 à 05.")
    f = RESULTATS / "meilleure.json"
    defaut = json.loads(f.read_text())["lora"] if f.exists() else choix[0]
    if defaut not in choix:
        defaut = choix[0]

    def comparer(prompt, lora, intensite, graine):
        if not prompt.strip():
            raise gr.Error("Écris un prompt.")
        activer(pipe, None)
        avant = generer(pipe, prompt, cfg, graine=int(graine))[0]
        activer(pipe, lora, intensite)
        return avant, generer(pipe, prompt, cfg, graine=int(graine))[0]

    with gr.Blocks(title="LoRA zellige") as app:
        gr.Markdown("# LoRA zellige marocain\nMême prompt, même graine : à gauche Stable Diffusion v1.5, à droite avec la LoRA. "
                    "Images **synthétiques**, sans valeur documentaire.")
        prompt = gr.Textbox(label="Prompt (en anglais, avec « moroccan zellige »)", value="a teapot decorated with moroccan zellige")
        with gr.Row():
            lora = gr.Dropdown(choix, value=defaut, label="LoRA (r = rang, s = étapes)")
            intensite = gr.Slider(0, 1.5, value=1.0, step=0.05, label="Intensité")
            graine = gr.Number(value=0, precision=0, minimum=0, label="Graine")
        bouton = gr.Button("Comparer", variant="primary")
        with gr.Row():
            sorties = [gr.Image(label="Sans LoRA"), gr.Image(label="Avec LoRA")]
        gr.Examples([[p] for f in ("domaine", "transfert") for p in prompts()[f]], [prompt])
        gr.on([bouton.click, prompt.submit], comparer, [prompt, lora, intensite, graine], sorties)
    return app


if __name__ == "__main__":
    construire().launch()
