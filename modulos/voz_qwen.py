"""Narración actuada con Qwen3-TTS VoiceDesign (gratis, corre en CPU, ~6 min por guion de 60 s).
A diferencia de Kokoro, sigue una dirección de actuación en texto (suspenso, susurro, tensión).
Se ejecuta con el Python de qwen-env:
    qwen-env/bin/python -m modulos.voz_qwen texto.txt salida.wav [estilo.txt]
"""
import sys
from pathlib import Path

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

ESTILO = ("Narrador masculino latinoamericano de crímenes reales, voz grave y cercana, como si le contara un secreto "
          "a un amigo de noche. Tenso e intrigante; baja la voz casi a un susurro en los momentos inquietantes, "
          "sube la energía y la sorpresa en los giros, pausas dramáticas cortas. Español latino neutro.")


def clonar(texto, salida, referencia, modelo="Qwen/Qwen3-TTS-12Hz-1.7B-Base"):
    """Misma voz en todos los videos: copia la del audio de referencia (su texto va en el .txt de al lado)."""
    m = Qwen3TTSModel.from_pretrained(modelo, dtype=torch.float32)
    ref_texto = Path(referencia).with_suffix(".txt").read_text(encoding="utf-8").strip()
    w, sr = m.generate_voice_clone(text=texto, language="Spanish", ref_audio=str(referencia), ref_text=ref_texto)
    sf.write(salida, w[0], sr)


def narrar(texto, salida, estilo=ESTILO, modelo="Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"):
    torch.set_num_threads(max(1, torch.get_num_threads()))
    m = Qwen3TTSModel.from_pretrained(modelo, dtype=torch.float32)
    w, sr = m.generate_voice_design(text=texto, instruct=estilo, language="Spanish")
    sf.write(salida, w[0], sr)


if __name__ == "__main__":
    a = sys.argv[1:]
    texto = open(a[0], encoding="utf-8").read()
    if len(a) > 2 and a[2].endswith(".wav"):
        clonar(texto, a[1], a[2])
    else:
        estilo = open(a[2], encoding="utf-8").read().strip() if len(a) > 2 else ESTILO
        narrar(texto, a[1], estilo)
