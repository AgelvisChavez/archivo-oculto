"""Mide cuándo se dice cada palabra en un audio (faster-whisper). Se ejecuta con el Python de voz-env:
    voz-env/bin/python -m modulos.tiempos audio.wav salida.json
"""
import json
import sys

from faster_whisper import WhisperModel


def main(audio, salida):
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(audio, language="es", word_timestamps=True)
    pal = [{"t": p.start, "d": p.end - p.start, "w": p.word.strip()} for s in segs for p in s.words]
    with open(salida, "w", encoding="utf-8") as f:
        json.dump(pal, f, ensure_ascii=False)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
