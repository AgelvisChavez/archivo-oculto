"""Voz clonada con Chatterbox Multilingual (Resemble AI, licencia MIT), en CPU.

Se ejecuta con el Python del entorno de voz (voz-env), no con el principal:
    voz-env/bin/python -m modulos.voz_clon tareas.json

tareas.json = {"referencia": "voces/x.wav", "exageracion": 0.7, "cfg": 0.35,
               "frases": [{"texto": "...", "salida": "ruta.wav"}, ...]}
Por cada frase escribe <salida> (wav) y <salida>.json con los tiempos de cada palabra,
medidos con faster-whisper sobre el audio generado. Si la transcripción no se parece al
texto (la IA se saltó o repitió algo), vuelve a generar hasta 3 veces.
"""
import difflib, json, re, sys, unicodedata
from pathlib import Path

import torch
import torchaudio as ta

torch.set_num_threads(max(1, torch.get_num_threads()))


def _norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ ]+", " ", s).split()


def main(ruta):
    tareas = json.loads(Path(ruta).read_text(encoding="utf-8"))
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel

    tts = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    asr = WhisperModel("small", device="cpu", compute_type="int8")
    ref = tareas["referencia"]
    for i, fr in enumerate(tareas["frases"]):
        mejor = None
        for intento in range(3):
            if intento:
                torch.manual_seed(1000 + intento * 17 + i)
            w = tts.generate(fr["texto"], language_id=tareas.get("idioma", "es"), audio_prompt_path=ref,
                             exaggeration=tareas.get("exageracion", 0.7), cfg_weight=tareas.get("cfg", 0.35),
                             temperature=tareas.get("temperatura", 0.8))
            ta.save(fr["salida"], w, tts.sr)
            segs, _ = asr.transcribe(fr["salida"], language="es", word_timestamps=True)
            pal = [{"t": p.start, "d": p.end - p.start, "w": p.word.strip()} for s in segs for p in s.words]
            parecido = difflib.SequenceMatcher(None, _norm(fr["texto"]), _norm(" ".join(p["w"] for p in pal))).ratio()
            print(f"  frase {i + 1}: parecido {parecido:.2f}", flush=True)
            if mejor is None or parecido > mejor[0]:
                mejor = (parecido, w, pal)
            if parecido >= 0.8:  # Whisper escribe números como cifras, así que nunca da 1.0 con ellos
                break
        parecido, w, pal = mejor
        ta.save(fr["salida"], w, tts.sr)
        # si coinciden en número, se usan las palabras del guion (ortografía correcta) con los tiempos medidos
        guion = fr["texto"].split()
        if len(guion) == len(pal):
            pal = [{**p, "w": g} for p, g in zip(pal, guion)]
        Path(fr["salida"] + ".json").write_text(json.dumps(pal, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
