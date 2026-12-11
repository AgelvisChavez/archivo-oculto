"""Junta dos copias de datos/estado.json sin perder publicaciones.

GitHub y la PC guardan el mismo archivo. Si los dos guardan casi a la vez, git choca. En vez de fallar,
el paso "Guardar estado" toma la versión que ya está en GitHub y le suma lo nuevo de esta ejecución.

Uso: python -m modulos.fusionar_estado MIO.json REMOTO.json   (escribe el resultado en REMOTO.json)
"""
import json, sys
from pathlib import Path

ORDEN = {"esperando_aprobacion": 0, "aprobado": 1, "descartado": 2, "publicado": 3}


def fusionar(mio, remoto):
    res = dict(remoto)
    videos = dict(remoto.get("videos", {}))
    for vid, v in mio.get("videos", {}).items():
        r = videos.get(vid)
        if r is None or ORDEN.get(v.get("estado"), 0) > ORDEN.get(r.get("estado"), 0):
            videos[vid] = v  # lo de esta ejecución avanzó más (p. ej. se publicó aquí)
        elif v.get("errores", 0) > r.get("errores", 0):
            videos[vid] = {**r, "errores": v["errores"]}
    res["videos"] = videos
    pubs = list(remoto.get("publicaciones", []))
    vistas = {(p.get("fecha"), p.get("video")) for p in pubs}
    for p in mio.get("publicaciones", []):
        if (p.get("fecha"), p.get("video")) not in vistas:
            pubs.append(p)
    res["publicaciones"] = sorted(pubs, key=lambda p: (p.get("fecha", ""), p.get("hora", "")))
    res["telegram_offset"] = max(mio.get("telegram_offset", 0), remoto.get("telegram_offset", 0))
    for k in ("telegram_chat_id",):
        if k in mio and k not in res:
            res[k] = mio[k]
    if mio.get("ultima_revision", {}).get("hora", "") > remoto.get("ultima_revision", {}).get("hora", ""):
        res["ultima_revision"] = mio["ultima_revision"]
    return res


if __name__ == "__main__":
    mio_p, remoto_p = Path(sys.argv[1]), Path(sys.argv[2])
    mio = json.loads(mio_p.read_text(encoding="utf-8"))
    remoto = json.loads(remoto_p.read_text(encoding="utf-8")) if remoto_p.exists() else {}
    remoto_p.write_text(json.dumps(fusionar(mio, remoto), ensure_ascii=False, indent=2), encoding="utf-8")
