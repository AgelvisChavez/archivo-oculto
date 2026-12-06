"""Narración con Google Gemini TTS: todo el guion en una sola toma, con dirección de actuación.

La clave se toma de GEMINI_API_KEY; si no existe, se envía un valor de relleno y el proxy del
entorno en la nube pone la clave guardada (secreto de red para generativelanguage.googleapis.com).
Devuelve un WAV mono de 24 kHz.
"""
import base64
import json
import os
import ssl
import time
import urllib.error
import urllib.request
import wave

URL = "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
MODELO = "gemini-2.5-flash-preview-tts"
VOZ = "Puck"
ESTILO = ("Narra en español latino neutro, como el narrador de un reel viral que le cuenta algo increíble a un amigo: "
          "ritmo rápido y continuo, mucha energía, sorpresa en los giros, suspenso antes de los datos fuertes, "
          "natural y conversacional, nada de tono de noticiero ni pausas largas. Lee exactamente este texto:")


def _contexto():
    ca = os.environ.get("SSL_CERT_FILE")
    return ssl.create_default_context(cafile=ca) if ca and os.path.exists(ca) else None


def narrar(texto, salida, voz=VOZ, modelo=MODELO, estilo=ESTILO):
    cuerpo = {
        "contents": [{"parts": [{"text": f"{estilo}\n\n{texto}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}},
        },
    }
    clave = os.environ.get("GEMINI_API_KEY", "clave-del-proxy")
    for intento in range(4):
        req = urllib.request.Request(URL.format(modelo=modelo), data=json.dumps(cuerpo).encode(),
                                     headers={"Content-Type": "application/json", "x-goog-api-key": clave})
        try:
            with urllib.request.urlopen(req, timeout=300, context=_contexto()) as r:
                d = json.load(r)
            break
        except urllib.error.HTTPError as e:
            detalle = e.read().decode(errors="replace")[:400]
            if e.code in (429, 500, 503) and intento < 3:
                print(f"   Gemini {e.code}, reintento…", flush=True)
                time.sleep(8 * (intento + 1))
                continue
            raise RuntimeError(f"Gemini TTS respondió {e.code}: {detalle}") from None
    parte = d["candidates"][0]["content"]["parts"][0]["inlineData"]
    pcm = base64.b64decode(parte["data"])
    sr = 24000
    if "rate=" in parte.get("mimeType", ""):
        sr = int(parte["mimeType"].split("rate=")[1].split(";")[0])
    with wave.open(str(salida), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)
    return salida
