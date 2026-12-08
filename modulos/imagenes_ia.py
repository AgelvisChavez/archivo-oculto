"""Genera imágenes cinematográficas con IA en el propio servidor (gratis y sin límite, solo CPU).
Modelo: Realistic Vision V6 (SD 1.5, licencia CreativeML OpenRAIL-M, permite uso comercial)
+ LCM-LoRA (OpenRAIL++) para generar en ~6 pasos + VAE ft-mse (MIT).
Se ejecuta con el Python de qwen-env (ya tiene torch):
    qwen-env/bin/python -m modulos.imagenes_ia pedidos.json carpeta_salida
pedidos.json = [{"archivo": "x.jpg", "prompt": "...", "semilla": 1}, ...]
"""
import json
import sys
import time
from pathlib import Path

import torch
from diffusers import AutoencoderKL, LCMScheduler, StableDiffusionPipeline
from PIL import Image, ImageFilter

ESTILO = ("cinematic film still, true crime documentary, moody night lighting, dramatic shadows, "
          "35mm photo, high detail, realistic, film grain, shallow depth of field")
NEGATIVO = ("nsfw, nude, naked, cleavage, lingerie, sexy, woman, girl, model, portrait, "
            "cartoon, illustration, painting, 3d render, anime, text, watermark, logo, letters, "
            "deformed, blurry, lowres, bad anatomy, extra fingers, gore, blood, face closeup")
# Sin personas salvo que el pedido diga "personas": true (este modelo tiende a meter modelos posando).
SIN_PERSONAS = "person, people, man, men, human, face, body, "


def cargar():
    torch.set_num_threads(max(1, torch.get_num_threads()))
    vae = AutoencoderKL.from_pretrained("stabilityai/sd-vae-ft-mse", torch_dtype=torch.float32)
    # se deja activado el filtro de seguridad del modelo: si detecta contenido sexual, la imagen sale en negro
    pipe = StableDiffusionPipeline.from_pretrained("SG161222/Realistic_Vision_V6.0_B1_noVAE", vae=vae,
                                                   torch_dtype=torch.float32)
    pipe.scheduler = LCMScheduler.from_config(pipe.scheduler.config)
    pipe.load_lora_weights("latent-consistency/lcm-lora-sdv1-5")
    pipe.fuse_lora()
    return pipe


def generar(pipe, prompt, salida, semilla=1, pasos=6, ancho=576, alto=1024, personas=False):
    t0 = time.time()
    neg = NEGATIVO if personas else SIN_PERSONAS + NEGATIVO
    r = pipe(f"{prompt}, {ESTILO}", negative_prompt=neg, num_inference_steps=pasos, guidance_scale=1.5,
             width=ancho, height=alto, generator=torch.Generator().manual_seed(semilla))
    if r.nsfw_content_detected and any(r.nsfw_content_detected):
        print(f"  {Path(salida).name}: DESCARTADA por el filtro de seguridad", flush=True)
        return
    img = r.images[0]
    # a 1080x1920 para el reel, con un poco de nitidez
    img = img.resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=3))
    img.save(salida, quality=92)
    print(f"  {Path(salida).name}: {time.time() - t0:.0f} s", flush=True)


if __name__ == "__main__":
    pedidos = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    carpeta = Path(sys.argv[2]); carpeta.mkdir(parents=True, exist_ok=True)
    pipe = cargar()
    for p in pedidos:
        generar(pipe, p["prompt"], carpeta / p["archivo"], p.get("semilla", 1), p.get("pasos", 6),
                personas=p.get("personas", False))
