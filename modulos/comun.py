"""Funciones compartidas: configuración, estado y Telegram."""
import json, os
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

RAIZ = Path(__file__).resolve().parent.parent
ESTADO = RAIZ / "datos" / "estado.json"
CONFIG = json.loads((RAIZ / "config.json").read_text(encoding="utf-8"))
ZONA = ZoneInfo(CONFIG["zona_horaria"])


def cargar_env():
    """Lee el archivo .env (si existe) sin sobrescribir variables ya definidas."""
    env = RAIZ / ".env"
    if env.exists():
        for linea in env.read_text().splitlines():
            if "=" in linea and not linea.strip().startswith("#"):
                k, v = linea.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


cargar_env()


def ahora():
    return datetime.now(ZONA)


def leer_estado():
    if ESTADO.exists():
        return json.loads(ESTADO.read_text(encoding="utf-8"))
    return {"videos": {}, "telegram_offset": 0, "publicaciones": []}


def guardar_estado(e):
    ESTADO.parent.mkdir(parents=True, exist_ok=True)
    ESTADO.write_text(json.dumps(e, ensure_ascii=False, indent=2), encoding="utf-8")


# ---------------- Telegram ----------------
def _tg(metodo, **kw):
    url = f"https://api.telegram.org/bot{os.environ['TELEGRAM_TOKEN']}/{metodo}"
    r = requests.post(url, timeout=120, **kw)
    datos = r.json()
    if not datos.get("ok"):
        raise RuntimeError(f"Telegram {metodo}: {datos}")
    return datos["result"]


def tg_mensaje(texto, botones=None):
    datos = {"chat_id": os.environ["TELEGRAM_CHAT_ID"], "text": texto[:4000],
             "disable_web_page_preview": True}
    if botones:
        datos["reply_markup"] = json.dumps({"inline_keyboard": botones})
    return _tg("sendMessage", data=datos)


TG_MAX = 45 * 1024 * 1024  # los bots de Telegram no pueden enviar archivos de más de 50 MB


def _vista_previa(ruta):
    """Copia comprimida (720p) solo para revisar en Telegram; a Instagram se sube el original."""
    import shutil, subprocess, tempfile
    ff = shutil.which("ffmpeg")
    if not ff:
        try:
            import imageio_ffmpeg
            ff = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            return None
    salida = Path(tempfile.gettempdir()) / f"previa_{Path(ruta).name}"
    r = subprocess.run([ff, "-v", "error", "-y", "-i", str(ruta), "-vf", "scale=720:-2", "-c:v", "libx264",
                        "-preset", "veryfast", "-b:v", "2500k", "-maxrate", "3M", "-bufsize", "6M",
                        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(salida)])
    return salida if r.returncode == 0 and salida.exists() and salida.stat().st_size < TG_MAX else None


def tg_video(ruta, texto):
    ruta = Path(ruta)
    if ruta.stat().st_size > TG_MAX:
        previa = _vista_previa(ruta)
        if not previa:  # sin ffmpeg: avisar con texto en vez de fallar
            return tg_mensaje(texto + "\n\n(El video pesa demasiado para Telegram; revísalo en la rama cola-videos de GitHub.)")
        ruta = previa
    with open(ruta, "rb") as f:
        return _tg("sendVideo", data={"chat_id": os.environ["TELEGRAM_CHAT_ID"], "caption": texto[:1000],
                                      "supports_streaming": "true"}, files={"video": f})


def tg_actualizaciones(offset):
    return _tg("getUpdates", data={"offset": offset, "timeout": 0,
                                   "allowed_updates": json.dumps(["callback_query", "message"])})


def tg_responder_boton(callback_id, texto):
    try:
        _tg("answerCallbackQuery", data={"callback_query_id": callback_id, "text": texto})
    except Exception:
        pass  # los botones viejos caducan; no es grave


def tg_editar_botones(chat_id, message_id, texto):
    try:
        _tg("editMessageText", data={"chat_id": chat_id, "message_id": message_id, "text": texto[:4000],
                                     "disable_web_page_preview": True})
    except Exception:
        pass
