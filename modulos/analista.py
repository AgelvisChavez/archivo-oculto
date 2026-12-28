"""Módulo 6 – Analista (métricas cada día, resumen por Telegram los domingos).

Descarga las métricas de cada Reel publicado, las guarda en datos/metricas.json
(el 'cerebro' diario las lee para decidir los próximos temas) y te manda un resumen por Telegram.
"""
import json, os
from datetime import datetime
from pathlib import Path

import requests

from modulos.comun import CONFIG, RAIZ, ahora, leer_estado, tg_mensaje
from modulos.publicador import API, obtener_ig_id

METRICAS = RAIZ / "datos" / "metricas.json"
CAMPOS = ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions",
          "ig_reels_avg_watch_time", "ig_reels_video_view_total_time"]


def metricas_reel(media_id, token):
    r = requests.get(f"{API}/{media_id}/insights", params={"metric": ",".join(CAMPOS), "access_token": token},
                     timeout=60).json()
    if "data" not in r:
        return {"error": r.get("error", {}).get("message", str(r))[:200]}
    return {m["name"]: m["values"][0]["value"] for m in r["data"]}


def main():
    token = os.environ["META_TOKEN"]
    ig = os.environ.get("IG_USER_ID") or obtener_ig_id(token)
    est = leer_estado()
    if not os.environ.get("TELEGRAM_CHAT_ID") and est.get("telegram_chat_id"):
        os.environ["TELEGRAM_CHAT_ID"] = str(est["telegram_chat_id"])
    cuenta = requests.get(f"{API}/{ig}", params={"fields": "followers_count,media_count", "access_token": token},
                          timeout=60).json()
    filas = []
    for vid, v in est["videos"].items():
        if v.get("estado") != "publicado":
            continue
        guion = RAIZ / "contenido" / "guiones" / f"{vid}.json"
        cat = json.loads(guion.read_text())["categoria"] if guion.exists() else "?"
        m = metricas_reel(v["media_id"], token)
        if "ig_reels_avg_watch_time" in m:
            m["retencion_seg"] = round(m["ig_reels_avg_watch_time"] / 1000, 1)
        filas.append({"video": vid, "categoria": cat, "publicado": v["publicado"], **m})
    historial = json.loads(METRICAS.read_text()) if METRICAS.exists() else []
    # se guarda una foto por semana (la del domingo) más la última: la de un día normal se reemplaza al día siguiente
    if historial and datetime.fromisoformat(historial[-1]["fecha"]).weekday() != 6:
        historial.pop()
    historial.append({"fecha": ahora().isoformat(), "seguidores": cuenta.get("followers_count"), "reels": filas})
    METRICAS.write_text(json.dumps(historial, ensure_ascii=False, indent=2))

    if ahora().weekday() != 6:
        return  # el resumen por Telegram solo sale los domingos

    buenos = sorted([f for f in filas if "views" in f], key=lambda f: f["views"], reverse=True)
    lineas = [f"📊 RESUMEN SEMANAL – {CONFIG['nombre_cuenta']}",
              f"Seguidores: {cuenta.get('followers_count')}"]
    if len(historial) > 1 and historial[-2].get("seguidores"):
        lineas.append(f"Cambio en la semana: {cuenta.get('followers_count', 0) - historial[-2]['seguidores']:+}")
    lineas.append("\n🏆 Mejores Reels:")
    for f in buenos[:5]:
        lineas.append(f"• {f['video']}: {f['views']:,} vistas · {f.get('shares',0)} compartidos · "
                      f"{f.get('saved',0)} guardados · ver {f.get('retencion_seg','?')} s promedio")
    lineas.append("\nEl cerebro diario usará estos datos para elegir temas y estilo.")
    tg_mensaje("\n".join(lineas))


if __name__ == "__main__":
    main()
