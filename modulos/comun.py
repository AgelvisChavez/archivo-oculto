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


def tg_video(ruta, texto):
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
