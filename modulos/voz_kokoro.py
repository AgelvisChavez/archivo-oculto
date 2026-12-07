"""Narración con Kokoro-82M (gratis, sin límite, corre en CPU). Se ejecuta con el Python de kokoro-env:
    kokoro-env/bin/python -m modulos.voz_kokoro texto.txt salida.wav [voz] [velocidad]
Voces en español: em_santa (la elegida para la cuenta), em_alex, ef_dora.
"""
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline


def narrar(texto, salida, voz="em_santa", velocidad=1.0):
    p = KPipeline(lang_code="e", repo_id="hexgrad/Kokoro-82M")
    audio = np.concatenate([x.audio.numpy() for x in p(texto, voice=voz, speed=velocidad)])
    sf.write(salida, audio, 24000)


if __name__ == "__main__":
    a = sys.argv[1:]
    narrar(open(a[0], encoding="utf-8").read(), a[1], a[2] if len(a) > 2 else "em_santa", float(a[3]) if len(a) > 3 else 1.0)
