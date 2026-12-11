"""Módulo 5 – Aprobación por Telegram + Publicador de Instagram (Meta Graph API).

Se ejecuta cada ~30 minutos (GitHub Actions). En cada vuelta:
  1. Envía a Telegram los videos nuevos de la cola, con botones ✅ Publicar / ❌ Descartar.
  2. Lee los botones que tocaste.
  3. Si es un horario de publicación y hay un video aprobado, lo sube como Reel.
"""
import json, os, sys, time
from datetime import datetime, timedelta
from pathlib import Path

import requests

from modulos.comun import (CONFIG, RAIZ, ahora, guardar_estado, leer_estado, tg_actualizaciones,
                           tg_editar_botones, tg_mensaje, tg_responder_boton, tg_video)

COLA = Path(os.environ.get("COLA_DIR", RAIZ / "contenido" / "videos"))
API = f"https://graph.facebook.com/{CONFIG['meta_api_version']}"


def caption_de(g):
    return (f"{g['titulo']}\n\n{g['descripcion']}\n\n" + " ".join(g["hashtags"]))[:2200]


# ---------- 1. enviar videos nuevos a Telegram ----------
def enviar_nuevos(est):
    for guion in sorted(COLA.glob("*.json")):
        vid = guion.stem
        mp4 = COLA / f"{vid}.mp4"
        if vid in est["videos"] or not mp4.exists():
            continue
        g = json.loads(guion.read_text(encoding="utf-8"))
        fecha = f"\n📅 Programado para el {g['publicar_desde']}" if g.get("publicar_desde") else ""
        tg_video(mp4, f"🎬 NUEVO REEL PARA APROBAR\n{g['titulo']}{fecha}")
        fuentes = "\n".join(f"• {f['nombre']}: {f['url']}" for f in g.get("fuentes", []))
        dudoso = "\n".join(f"• {x}" for x in g.get("verificacion", {}).get("hipotesis_o_leyenda", []))
        texto = (f"📝 TEXTO DEL POST:\n{caption_de(g)}\n\n🔎 FUENTES:\n{fuentes}\n\n"
                 f"⚠️ NO CONFIRMADO (el guion lo aclara):\n{dudoso or '—'}\n\n"
                 "ℹ️ El bot revisa los botones cada 30-60 min: tu ✅ queda guardado aunque no responda al instante.\n"
                 "Recuerda: al publicarse, revisa que tenga la etiqueta 'Info de IA'.")
        tg_mensaje(texto, [[{"text": "✅ Publicar", "callback_data": f"ok|{vid}"},
                            {"text": "❌ Descartar", "callback_data": f"no|{vid}"}]])
        est["videos"][vid] = {"estado": "esperando_aprobacion", "enviado": ahora().isoformat()}
        if not CONFIG["aprobacion_manual"]:
            est["videos"][vid]["estado"] = "aprobado"
        print("Enviado a Telegram:", vid)


# ---------- 2. leer botones ----------
def _seguro(fn, *a):
    """Las respuestas a Telegram son cortesía: si fallan (p. ej. 'query is too old', porque el bot revisa cada
    ~30-60 min y Telegram da los botones por vencidos), la aprobación igual debe quedar guardada."""
    try:
        fn(*a)
    except Exception as e:
        print("  aviso Telegram (no grave):", str(e)[:200])


def leer_botones(est):
    try:
        actualizaciones = tg_actualizaciones(est.get("telegram_offset", 0))
    except Exception as e:
        # un corte de conexión con Telegram no debe tumbar la ejecución: los botones se leen en la próxima
        print("  aviso Telegram (no grave), sigo sin leer botones:", str(e)[:200])
        actualizaciones = []
    print(f"Telegram: {len(actualizaciones)} actualizaciones nuevas")
    # diagnóstico visible en el repo: qué recibió el bot en la última revisión
    est["ultima_revision"] = {"hora": ahora().isoformat(timespec="seconds"), "actualizaciones": len(actualizaciones),
                              "botones": [(u.get("callback_query") or {}).get("data") for u in actualizaciones]}
    for u in actualizaciones:
        est["telegram_offset"] = u["update_id"] + 1
        cb = u.get("callback_query")
        if not cb:
            continue
        if str(cb["from"]["id"]) != str(os.environ["TELEGRAM_CHAT_ID"]):
            print("  botón ignorado: no es del dueño", cb["from"]["id"])
            continue  # solo tú puedes aprobar
        accion, vid = cb["data"].split("|", 1)
        v = est["videos"].get(vid)
        print("  botón", accion, vid, "estado actual:", v and v["estado"])
        if not v or v["estado"] not in ("esperando_aprobacion", "aprobado"):
            _seguro(tg_responder_boton, cb["id"], "Este video ya fue procesado.")
            continue
        msg = cb["message"]
        if accion == "ok":
            v["estado"] = "aprobado"; v["aprobado"] = ahora().isoformat()
            desde = ""
            if (COLA / f"{vid}.json").exists():
                desde = json.loads((COLA / f"{vid}.json").read_text(encoding="utf-8")).get("publicar_desde", "")
            cuando = f"el {desde} en el primer horario" if desde and desde > ahora().date().isoformat() else "en el próximo horario"
            _seguro(tg_responder_boton, cb["id"], f"✅ Aprobado. Se publicará {cuando}.")
            _seguro(tg_editar_botones, msg["chat"]["id"], msg["message_id"],
                    msg.get("text", "") + f"\n\n✅ APROBADO – se publicará {cuando}")
        else:
            v["estado"] = "descartado"
            _seguro(tg_responder_boton, cb["id"], "❌ Descartado.")
            _seguro(tg_editar_botones, msg["chat"]["id"], msg["message_id"], msg.get("text", "") + "\n\n❌ DESCARTADO")


# ---------- 3. publicar ----------
def turno_actual(est):
    """Devuelve el horario más reciente que ya empezó hoy y no se usó (ej. '12:30').
    GitHub a veces se salta ejecuciones programadas durante horas: por eso un horario perdido se recupera
    en la siguiente ejecución del día (sin ventana fija), dejando al menos 2 h entre publicaciones."""
    n = ahora(); hoy = n.date().isoformat()
    de_hoy = [p for p in est["publicaciones"] if p["fecha"] == hoy]
    usados = [p["turno"] for p in de_hoy]
    if len(usados) >= CONFIG["max_reels_por_dia"]:
        return None
    if any(p.get("hora") and n - datetime.fromisoformat(p["hora"]) < timedelta(hours=2) for p in de_hoy):
        return None
    pendiente = None
    for h in CONFIG["horarios_publicacion"]:
        hh, mm = map(int, h.split(":"))
        if n.replace(hour=hh, minute=mm, second=0, microsecond=0) <= n and h not in usados:
            pendiente = h  # el último horario ya alcanzado y sin usar
    return pendiente


def url_publica(ruta_mp4):
    """URL pública del video en la rama cola-videos (el repo es público). Instagram lo descarga de ahí."""
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not repo:
        return None
    return f"https://raw.githubusercontent.com/{repo}/cola-videos/{Path(ruta_mp4).name}"


def crear_contenedor(ruta_mp4, caption, token, ig, portada_ms=None):
    base = {"media_type": "REELS", "caption": caption, "share_to_feed": "true", "access_token": token}
    if portada_ms:  # portada = el gancho ya animado (lo calcula modulos/motion.py)
        base["thumb_offset"] = str(int(portada_ms))
    # a) método principal: Instagram descarga el video desde GitHub
    url = url_publica(ruta_mp4)
    if url:
        r = requests.post(f"{API}/{ig}/media", data={**base, "video_url": url}, timeout=60).json()
        if "id" in r:
            return r["id"]
        print("video_url falló, pruebo subida directa:", r)
    # b) respaldo: subida directa del archivo
    r = requests.post(f"{API}/{ig}/media", data={**base, "upload_type": "resumable"}, timeout=60).json()
    if "id" not in r:
        raise RuntimeError(f"Error creando contenedor: {r}")
    datos = Path(ruta_mp4).read_bytes()
    up = requests.post(r["uri"], headers={"Authorization": f"OAuth {token}", "offset": "0",
                                          "file_size": str(len(datos))}, data=datos, timeout=600)
    if up.status_code >= 300:
        raise RuntimeError(f"Error subiendo video: {up.text}")
    return r["id"]


def publicar_reel(ruta_mp4, caption, portada_ms=None):
    token = os.environ["META_TOKEN"]
    ig = os.environ.get("IG_USER_ID") or obtener_ig_id(token)
    cont = crear_contenedor(ruta_mp4, caption, token, ig, portada_ms)
    # b) esperar que Instagram procese el video
    for _ in range(40):
        s = requests.get(f"{API}/{cont}", params={"fields": "status_code,status", "access_token": token},
                         timeout=60).json()
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") == "ERROR":
            raise RuntimeError(f"Instagram rechazó el video: {s}")
        time.sleep(15)
    else:
        raise RuntimeError("Instagram tardó demasiado en procesar el video")
    # c) publicar
    p = requests.post(f"{API}/{ig}/media_publish", data={"creation_id": cont, "access_token": token},
                      timeout=60).json()
    if "id" not in p:
        raise RuntimeError(f"Error publicando: {p}")
    link = requests.get(f"{API}/{p['id']}", params={"fields": "permalink", "access_token": token},
                        timeout=60).json().get("permalink", "")
    return p["id"], link


def obtener_ig_id(token):
    """Con el token de la página de Facebook, encuentra la cuenta de Instagram conectada."""
    pag = requests.get(f"{API}/me", params={"fields": "id,instagram_business_account",
                                           "access_token": token}, timeout=60).json()
    if "instagram_business_account" not in pag:
        raise RuntimeError(f"La página no tiene Instagram conectado o el token no es de página: {pag}")
    return pag["instagram_business_account"]["id"]


def publicar_facebook(ruta_mp4, descripcion):
    """Publica el mismo video como Reel en la página de Facebook (más alcance y monetización de Facebook)."""
    token = os.environ["META_TOKEN"]
    pagina = requests.get(f"{API}/me", params={"fields": "id", "access_token": token}, timeout=60).json()["id"]
    ini = requests.post(f"{API}/{pagina}/video_reels", data={"upload_phase": "start", "access_token": token},
                        timeout=60).json()
    if "video_id" not in ini:
        raise RuntimeError(f"Facebook no inició la subida: {ini}")
    video_id = ini["video_id"]
    url = url_publica(ruta_mp4)
    if url:  # Facebook descarga el video desde GitHub
        up = requests.post(ini["upload_url"], headers={"Authorization": f"OAuth {token}", "file_url": url},
                           timeout=600)
    else:
        datos = Path(ruta_mp4).read_bytes()
        up = requests.post(ini["upload_url"], headers={"Authorization": f"OAuth {token}", "offset": "0",
                                                      "file_size": str(len(datos))}, data=datos, timeout=600)
    if up.status_code >= 300:
        raise RuntimeError(f"Facebook rechazó la subida: {up.text}")
    fin = requests.post(f"{API}/{pagina}/video_reels",
                        data={"upload_phase": "finish", "video_id": video_id, "video_state": "PUBLISHED",
                              "description": descripcion, "access_token": token}, timeout=60).json()
    if not fin.get("success"):
        raise RuntimeError(f"Facebook no publicó el Reel: {fin}")
    return video_id, f"https://www.facebook.com/reel/{video_id}"


def publicar_si_toca(est):
    turno = turno_actual(est)
    if not turno:
        return
    hoy = ahora().date().isoformat()
    candidatos = []
    for k, v in est["videos"].items():
        if v["estado"] != "aprobado" or not (COLA / f"{k}.json").exists():
            continue
        gk = json.loads((COLA / f"{k}.json").read_text(encoding="utf-8"))
        desde = gk.get("publicar_desde", "")
        if desde and desde > hoy:
            continue  # programado para otro día (p. ej. aniversario)
        # orden: 0 = el programado para HOY (aniversarios), 1 = atrasados, 2 = sin fecha (por orden de aprobación)
        prioridad = 0 if desde == hoy else 1 if desde else 2
        candidatos.append((prioridad, desde, v.get("aprobado", ""), k))
    if not candidatos:
        return
    if any(p.get("fecha") == hoy and p.get("programado") for p in est["publicaciones"]):
        # ya salió hoy el programado del día: quedan atrasados y extras sin fecha
        candidatos = [c for c in candidatos if c[0] != 0]
        if not candidatos:
            return
    candidatos.sort()
    vid = candidatos[0][3]
    g = json.loads((COLA / f"{vid}.json").read_text(encoding="utf-8"))
    print("Publicando", vid, "en turno", turno)
    try:
        media_id, link = publicar_reel(COLA / f"{vid}.mp4", caption_de(g), g.get("portada_ms"))
    except Exception as e:
        est["videos"][vid]["errores"] = est["videos"][vid].get("errores", 0) + 1
        tg_mensaje(f"⚠️ No pude publicar '{g['titulo']}'.\nError: {str(e)[:800]}\nLo reintentaré en el próximo horario.")
        raise
    est["videos"][vid].update(estado="publicado", media_id=media_id, link=link, publicado=ahora().isoformat())
    est["publicaciones"].append({"fecha": ahora().date().isoformat(), "turno": turno, "video": vid,
                                 "hora": ahora().isoformat(timespec="seconds"), "media_id": media_id,
                                 "programado": g.get("publicar_desde") == ahora().date().isoformat()})
    tg_mensaje(f"🚀 ¡Publicado en Instagram!\n{g['titulo']}\n{link}\n\n👉 Abre el Reel y confirma que tenga la etiqueta 'Info de IA'.")
    # Facebook: si falla, no afecta a Instagram (ya está publicado); solo avisa.
    try:
        fb_id, fb_link = publicar_facebook(COLA / f"{vid}.mp4", caption_de(g))
        est["videos"][vid].update(fb_id=fb_id, fb_link=fb_link)
        tg_mensaje(f"📘 También publicado en Facebook:\n{fb_link}")
    except Exception as e:
        tg_mensaje(f"⚠️ Instagram OK, pero no pude publicar en Facebook.\nError: {str(e)[:600]}")
        print("Error Facebook:", e)


def vincular_chat(est):
    """Si no hay TELEGRAM_CHAT_ID, el primer '/start' que reciba el bot queda como dueño (una sola vez)."""
    if os.environ.get("TELEGRAM_CHAT_ID"):
        return True
    if est.get("telegram_chat_id"):
        os.environ["TELEGRAM_CHAT_ID"] = str(est["telegram_chat_id"])
        return True
    for u in tg_actualizaciones(est.get("telegram_offset", 0)):
        est["telegram_offset"] = u["update_id"] + 1
        m = u.get("message") or {}
        if m.get("chat", {}).get("type") == "private" and m.get("text", "").startswith("/start"):
            est["telegram_chat_id"] = m["chat"]["id"]
            os.environ["TELEGRAM_CHAT_ID"] = str(m["chat"]["id"])
            tg_mensaje("👋 ¡Hola! Soy el bot de Archivo Oculto. Aquí te llegarán los Reels para aprobar "
                       "con ✅ Publicar o ❌ Descartar. Nadie más puede controlarme.")
            return True
    print("Esperando que el dueño toque 'Iniciar' en el bot de Telegram.")
    return False


def main():
    if not os.environ.get("TELEGRAM_TOKEN"):
        # antes salía en silencio con "success" y nadie se enteraba; ahora la ejecución sale en ROJO
        print("ERROR: falta TELEGRAM_TOKEN en los Secrets de GitHub (Settings > Secrets > Actions).")
        sys.exit(1)
    est = leer_estado()
    print(f"Estado: offset {est.get('telegram_offset')}, "
          f"{sum(v['estado'] == 'esperando_aprobacion' for v in est['videos'].values())} esperando aprobación")
    if not vincular_chat(est):
        guardar_estado(est)
        return
    try:
        enviar_nuevos(est)
        leer_botones(est)
        if os.environ.get("META_TOKEN"):
            publicar_si_toca(est)
        else:
            print("Aún no hay META_TOKEN: solo aprobación, sin publicar.")
    finally:
        guardar_estado(est)


if __name__ == "__main__":
    main()
