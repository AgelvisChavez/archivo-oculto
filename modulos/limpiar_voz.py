"""Quita ruido de fondo de las voces generadas (resemble-enhance, licencia MIT), en CPU.

Se ejecuta con el Python del entorno de limpieza (enh-env):
    enh-env/bin/python -m modulos.limpiar_voz entrada1.wav salida1.wav [entrada2.wav salida2.wav ...]
"""
import sys

import torch
import torchaudio
from resemble_enhance.enhancer.inference import denoise


def main(pares):
    for ent, sal in zip(pares[::2], pares[1::2]):
        w, sr = torchaudio.load(ent)
        o, sr2 = denoise(w.mean(0), sr, torch.device("cpu"))
        torchaudio.save(sal, o.unsqueeze(0).cpu(), sr2)
        print("  limpia:", sal, flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
