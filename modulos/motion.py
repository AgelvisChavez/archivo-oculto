"""Reel estilo 'expediente' con motion graphics (prueba de estilo v2).

Mantiene imágenes IA de fondo pero encima dibuja con código: paneles tipo ventana, contadores,
brújula, mapa, sellos, stickers naranjas, subtítulos con palabra clave resaltada, barra de
progreso y efectos de sonido. Todo gratis y automático.

Uso:  python -m modulos.motion contenido/guiones/<id>.json
"""
import asyncio, json, math, random, subprocess, sys, time, unicodedata, urllib.parse, wave
from functools import lru_cache
from io import BytesIO
from pathlib import Path

import edge_tts
import imageio_ffmpeg
import numpy as np
import requests
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

FF = imageio_ffmpeg.get_ffmpeg_exe()
RAIZ = Path(__file__).resolve().parent.parent
W, H, FPS, SR = 1080, 1920, 30, 44100
NAR, ROJO, BL, GRIS = (255, 122, 26), (230, 45, 45), (255, 255, 255), (170, 170, 175)
SOBRE = 1.09  # margen para el movimiento de cámara (poco: cada % de zoom agranda y ablanda la imagen)


# ---------------- utilidades ----------------
@lru_cache(None)
def F(tipo, tam):
    rutas = {"titulo": [RAIZ / "assets/fonts/Anton-Regular.ttf"],
             "mono": [RAIZ / "assets/fonts/SpaceMono-Bold.ttf"],
             "sans": ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                      RAIZ / "assets/fonts/SpaceMono-Bold.ttf"]}
    for r in rutas[tipo]:
        if Path(r).exists():
            return ImageFont.truetype(str(r), tam)
    return ImageFont.load_default()


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def norm(w):
    w = "".join(c for c in unicodedata.normalize("NFD", w.upper()) if unicodedata.category(c) != "Mn")
    return "".join(c for c in w if c.isalnum())


# ---------------- voz ----------------
async def _voz(texto, voz, mp3):
    com = edge_tts.Communicate(texto, voz, rate="+10%", boundary="WordBoundary")
    pal = []
    with open(mp3, "wb") as f:
        async for c in com.stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"] == "WordBoundary":
                pal.append({"t": c["offset"] / 1e7, "d": c["duration"] / 1e7, "w": c["text"]})
    return pal


def voz(texto, nombre_voz, mp3):
    for i in range(4):
        try:
            pal = asyncio.run(_voz(texto, nombre_voz, mp3))
            pcm = subprocess.run([FF, "-v", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                 capture_output=True, check=True).stdout
            pcm = np.frombuffer(pcm, dtype=np.float32).copy()
            # quita el silencio inicial de la voz para que la frase arranque justo en el corte
            sonido = np.flatnonzero(np.abs(pcm) > 0.03 * np.abs(pcm).max())
            ini = max(0, int(sonido[0]) - int(0.015 * SR)) if len(sonido) else 0
            pal = [{**p, "t": max(0.0, p["t"] - ini / SR)} for p in pal]
            return pal, pcm[ini:]
        except Exception as e:
            print("  reintento voz:", e); time.sleep(3)
    raise RuntimeError("No se pudo generar la voz")


# ---------------- imágenes ----------------
ESTILO = ", vertical 9:16, cinematic photography, dramatic lighting, dark moody, high detail, no text, no watermark"


def imagen_fal(prompt, ruta):
    """Flux (fal.ai) a resolución completa: mucho más nítida que la gratis (576x1024). ≈ $0.008 por imagen."""
    import os
    for i in range(3):
        try:
            r = requests.post("https://fal.run/fal-ai/flux/schnell", headers={"Authorization": f"Key {os.environ['FAL_KEY']}"},
                              json={"prompt": prompt + ESTILO, "image_size": {"width": 1248, "height": 2208},
                                    "num_inference_steps": 4}, timeout=150)
            r.raise_for_status()
            ruta.write_bytes(requests.get(r.json()["images"][0]["url"], timeout=90).content)
            (ruta.parent / (ruta.stem + ".fal")).touch()  # marca: esta imagen no tiene marca de agua que recortar
            return True
        except Exception as e:
            print("  reintento imagen fal:", e); time.sleep(5)
    return False


def imagen(prompt, ruta, semilla):
    import os
    bw, bh = int(W * SOBRE), int(H * SOBRE)
    if not ruta.exists() and os.environ.get("FAL_KEY"):
        imagen_fal(prompt, ruta)
    if not ruta.exists():
        url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt + ESTILO) +
               f"?width=1080&height=1920&nologo=true&seed={semilla}")
        for i in range(6):
            time.sleep(15 + 10 * i)  # el servicio gratis rechaza pedidos seguidos (402)
            try:
                r = requests.get(url, timeout=150)
                if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
                    ruta.write_bytes(r.content); break
                print("  reintento imagen", r.status_code)
            except Exception as e:
                print("  reintento imagen:", e)
    if ruta.exists():
        im = Image.open(ruta).convert("RGB")
        if not (ruta.parent / (ruta.stem + ".fal")).exists():
            im = im.crop((0, 0, im.width, int(im.height * 0.94)))  # quita marca de agua inferior (gratis)
    else:  # respaldo: degradado oscuro (los gráficos siguen funcionando)
        im = Image.linear_gradient("L").resize((64, 64)).convert("RGB")
    esc = max(bw / im.width, bh / im.height)
    pequeña = esc > 1.3
    im = im.resize((math.ceil(im.width * esc), math.ceil(im.height * esc)), Image.LANCZOS)
    if pequeña:  # imagen agrandada (servicio gratis): recupera bordes para que no se vea borrosa
        im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=2))
    x, y = (im.width - bw) // 2, (im.height - bh) // 2
    im = im.crop((x, y, x + bw, y + bh))
    return gradear(im)


def gradear(im):
    """Gradación común para todas las escenas (skill color-motion): sombras frías azul petróleo,
    luces cálidas, curva S suave y saturación contenida. Así imágenes IA distintas parecen un mismo rodaje."""
    a = np.asarray(im).astype(np.float32) / 255
    lum = (a @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
    a = lum + (a - lum) * 0.72                                       # saturación contenida
    s = a * a * (3 - 2 * a)                                          # curva S (contraste cinematográfico)
    a = a * 0.7 + s * 0.3
    a += (1 - lum) * np.array([-0.025, 0.012, 0.035], np.float32)   # sombras azul petróleo
    a += lum * np.array([0.045, 0.018, -0.03], np.float32)          # luces cálidas
    a = np.clip(a * 0.66 + 0.012, 0, 1)                              # más oscuro para que lean los gráficos
    return Image.fromarray((a * 255).astype(np.uint8))


# ---------------- capas fijas ----------------
def capa_viñeta():
    m = Image.radial_gradient("L").resize((W, H))  # 0 centro → 255 borde
    return m.point(lambda v: int(max(0, v - 90) * 1.25))


def capas_grano(n=4):
    rng = np.random.default_rng(1)
    return [Image.fromarray(rng.integers(0, 255, (H // 2, W // 2), dtype=np.uint8)).resize((W, H)).convert("RGB")
            for _ in range(n)]


@lru_cache(None)
def panel(w, h, titulo):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # ficha de archivo sobria: esquinas casi rectas, filo naranja arriba, rótulo mono a la izquierda
    d.rounded_rectangle([0, 0, w - 1, h - 1], 8, fill=(10, 10, 12, 222), outline=(255, 255, 255, 38), width=2)
    d.rectangle([0, 0, w - 1, 5], fill=NAR + (255,))
    d.rectangle([2, 6, w - 3, 62], fill=(22, 22, 26, 235))
    d.rectangle([28, 27, 42, 41], fill=NAR + (255,))
    d.text((60, 34), titulo.upper(), font=F("mono", 26), fill=GRIS, anchor="lm")
    d.text((w - 28, 34), f"REF {CASO}", font=F("mono", 22), fill=(110, 110, 116), anchor="rm")
    return im


@lru_cache(None)
def sticker(texto, rojo=False):
    f = F("titulo", 84)
    tw = int(ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(texto, font=f))
    im = Image.new("RGBA", (tw + 90, 150), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([8, 12, tw + 82, 138], 18, fill=(ROJO if rojo else NAR) + (255,))
    d.text(((tw + 90) / 2, 76), texto, font=f, fill=BL, anchor="mm")
    return im.rotate(-6, expand=True, resample=Image.BICUBIC)


def pegar_escalado(fr, im, cx, cy, s):
    if s <= 0.02:
        return
    if abs(s - 1) > 0.01:
        im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BILINEAR)
    fr.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)


def pop(x):
    """0→1 con rebote (para stickers y sellos)."""
    if x <= 0:
        return 0
    # rebote contenido (4 %): la historia es seria, un rebote grande se ve de juguete
    if x < 0.6:
        return ease(x / 0.6) * 1.04
    return 1.04 - 0.04 * ease((x - 0.6) / 0.4)


# ---------------- gráficos por escena ----------------
PX, PY, PW = 90, 300, 900
CASO = "000"  # número de expediente; lo fija crear() a partir del guion


SALIDA = 0.2  # seg. antes del corte en que el panel sale hacia arriba (corte "en movimiento")


def ease_in(x):
    x = min(max(x, 0.0), 1.0)
    return x ** 3


def ov_panel(fr, d, titulo, h, tl):
    # entra desde abajo con ease-out; sale hacia arriba con ease-in justo antes del corte,
    # así el movimiento cruza el corte en la misma dirección que el siguiente panel que entra
    dy = int((1 - ease(tl / 0.35)) * 80) - int(ease_in((tl - (DUR_ACTUAL - SALIDA)) / SALIDA) * 70)
    fr.paste(panel(PW, h, titulo), (PX, PY + dy), panel(PW, h, titulo))
    return PY + dy


DUR_ACTUAL = 99.0


def dibujar(fr, d, e, tl, dur):
    global DUR_ACTUAL
    DUR_ACTUAL = dur
    tipo = e.get("ov")
    if tipo == "contador":
        y = ov_panel(fr, d, e["titulo"], 470, tl)
        k = ease(tl / e.get("t_cuenta", 1.4))
        n = int(round(e["num"] * k))
        d.text((W / 2, y + 220), f"{n:,}".replace(",", "."), font=F("titulo", 210), fill=NAR, anchor="mm")
        d.text((W / 2, y + 370), e["label"], font=F("titulo", 64), fill=BL, anchor="mm")
        if e.get("extra") and tl > 1.8:
            txt = e["extra"][:int((tl - 1.8) * 30)]
            d.text((W / 2, y + 430), txt, font=F("mono", 34), fill=ROJO, anchor="mm")
    elif tipo == "expediente":
        lineas = e["lineas"]
        y = ov_panel(fr, d, e["titulo"], 120 + 78 * len(lineas), tl)
        chars = int(max(0, tl - 0.3) * 26)
        for i, ln in enumerate(lineas):
            vis = ln[:max(0, chars)]
            chars -= len(ln)
            d.text((PX + 50, y + 100 + i * 78), vis, font=F("mono", 44), fill=BL if i % 2 == 0 else NAR)
            if 0 < len(vis) < len(ln) and int(tl * 4) % 2 == 0:
                cx = PX + 50 + d.textlength(vis, font=F("mono", 44))
                d.rectangle([cx + 4, y + 104 + i * 78, cx + 26, y + 150 + i * 78], fill=NAR)
    elif tipo == "brujula":
        y = ov_panel(fr, d, e["titulo"], 640, tl)
        cx, cy, r = W / 2, y + 320, 200
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=GRIS, width=6)
        for a in range(0, 360, 15):
            ra = math.radians(a); l = 26 if a % 90 == 0 else 12
            d.line([cx + (r - l) * math.sin(ra), cy - (r - l) * math.cos(ra), cx + r * math.sin(ra), cy - r * math.cos(ra)],
                   fill=GRIS, width=4)
        for txt, a in (("N", 0), ("E", 90), ("S", 180), ("O", 270)):
            ra = math.radians(a)
            d.text((cx + (r - 58) * math.sin(ra), cy - (r - 58) * math.cos(ra)), txt, font=F("titulo", 44),
                   fill=NAR if txt == "N" else BL, anchor="mm")
        ang = math.radians(170 * math.sin(tl * 2.3) + 90 * math.sin(tl * 7.1) + 40 * math.sin(tl * 13))
        tip = (cx + (r - 40) * math.sin(ang), cy - (r - 40) * math.cos(ang))
        tail = (cx - 70 * math.sin(ang), cy + 70 * math.cos(ang))
        side = (math.cos(ang) * 16, math.sin(ang) * 16)
        d.polygon([tip, (cx + side[0], cy + side[1]), tail, (cx - side[0], cy - side[1])], fill=ROJO)
        d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=BL)
        if int(tl * 3) % 2 == 0:
            d.text((W / 2, y + 590), e["label"], font=F("mono", 40), fill=ROJO, anchor="mm")
    elif tipo == "mapa":
        y = ov_panel(fr, d, e["titulo"], 640, tl)
        x0, y0 = PX + 30, y + 80
        for i in range(0, 840, 70):
            d.line([x0 + i, y0, x0 + i, y0 + 520], fill=(40, 40, 46), width=2)
        for j in range(0, 540, 70):
            d.line([x0, y0 + j, x0 + 840, y0 + j], fill=(40, 40, 46), width=2)
        base, cayos, real = (x0 + 140, y0 + 160), (x0 + 120, y0 + 420), (x0 + 700, y0 + 230)
        d.ellipse([base[0] - 14, base[1] - 14, base[0] + 14, base[1] + 14], fill=BL)
        d.text((base[0] + 28, base[1]), e.get("origen", "ORIGEN"), font=F("mono", 30), fill=BL, anchor="lm")
        if tl > 0.8 and e.get("supuesto"):
            d.ellipse([cayos[0] - 12, cayos[1] - 12, cayos[0] + 12, cayos[1] + 12], outline=GRIS, width=4)
            d.text((cayos[0] + 26, cayos[1]), e["supuesto"], font=F("mono", 30), fill=GRIS, anchor="lm")
        k = ease((tl - 1.4) / 2.0)
        if k > 0:
            n = 22
            for s in range(int(n * k)):
                a, b = s / n, (s + 0.5) / n
                d.line([base[0] + (real[0] - base[0]) * a, base[1] + (real[1] - base[1]) * a,
                        base[0] + (real[0] - base[0]) * b, base[1] + (real[1] - base[1]) * b], fill=NAR, width=6)
        if k >= 1:
            rr = 20 + 8 * math.sin(tl * 8)
            d.ellipse([real[0] - rr, real[1] - rr, real[0] + rr, real[1] + rr], outline=NAR, width=5)
            d.text((real[0], real[1] - 60), e.get("destino", "¿AQUÍ?"), font=F("titulo", 56), fill=NAR, anchor="mm")
    elif tipo == "combustible":
        y = ov_panel(fr, d, e["titulo"], 560, tl)
        nivel = 1 - ease(tl / (dur * 0.75))
        d.text((PX + 50, y + 110), "COMBUSTIBLE", font=F("mono", 38), fill=GRIS)
        d.text((PX + PW - 50, y + 110), f"{int(nivel * 100):3d}%", font=F("mono", 38),
               fill=ROJO if nivel < 0.25 else NAR, anchor="ra")
        d.rounded_rectangle([PX + 50, y + 170, PX + PW - 50, y + 240], 14, outline=GRIS, width=4)
        if nivel > 0.01:
            d.rounded_rectangle([PX + 58, y + 178, PX + 58 + (PW - 116) * nivel, y + 232], 10,
                                fill=ROJO if nivel < 0.25 else NAR)
        d.text((PX + 50, y + 300), "SEÑAL DE RADIO", font=F("mono", 38), fill=GRIS)
        amp = 60 * max(0.0, 1 - tl / (dur * 0.85))
        pts = [(PX + 50 + i * 8, y + 430 + amp * math.sin(i * 0.5 + tl * 12) * math.sin(i * 0.07 + tl))
               for i in range(101)]
        d.line(pts, fill=NAR if amp > 1 else ROJO, width=5)
        if amp <= 1 and int(tl * 3) % 2 == 0:
            d.text((W / 2, y + 510), "SEÑAL PERDIDA", font=F("mono", 40), fill=ROJO, anchor="mm")
    elif tipo == "reloj":
        y = ov_panel(fr, d, e["titulo"], 520, tl)
        d.text((W / 2, y + 230), e["hora"], font=F("titulo", 230), fill=NAR, anchor="mm")
        d.text((W / 2, y + 400), e["label"], font=F("titulo", 64), fill=BL, anchor="mm")
        if tl > dur * 0.5:
            d.line([PX + 60, y + 470, PX + PW - 60, y + 470], fill=ROJO, width=5)
    elif tipo == "sello":
        y = ov_panel(fr, d, e["titulo"], 660, tl)
        noms = e.get("lugares")
        if noms and len(noms) == 3:  # triángulo entre 3 lugares (opcional)
            pts = [(PX + 180, y + 470), (PX + 640, y + 170), (PX + 560, y + 560)]
            k = ease((tl - 0.3) / 1.6)
            for i in range(3):
                a, b = pts[i], pts[(i + 1) % 3]
                seg = min(max(k * 3 - i, 0), 1)
                if seg > 0:
                    d.line([a, (a[0] + (b[0] - a[0]) * seg, a[1] + (b[1] - a[1]) * seg)], fill=ROJO, width=7)
            for i, (p, nmb) in enumerate(zip(pts, noms)):
                d.ellipse([p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10], fill=BL)
                d.text((p[0], p[1] + (-36 if i == 1 else 36)), nmb, font=F("mono", 28), fill=GRIS, anchor="mm")
        else:  # documento con renglones tachados (sirve para cualquier caso)
            rng = random.Random(len(e["titulo"]))
            for i in range(7):
                yy = y + 120 + i * 66
                ancho = rng.randint(380, 760)
                if tl > 0.25 + i * 0.12:
                    d.rectangle([PX + 60, yy, PX + 60 + ancho, yy + 30],
                                fill=(8, 8, 8) if i % 3 != 1 else (58, 58, 62))
        s = pop((tl - e["t_sello"]) / 0.3) if tl >= e["t_sello"] else 0
        if s:
            pegar_escalado(fr, sello_img(e["sello"]), W / 2, y + 330, 2.2 - 1.2 * min(s, 1) if s < 1 else s)
    elif tipo == "veredicto":
        y = ov_panel(fr, d, e["titulo"], 120 + 120 * len(e["lineas"]), tl)
        for i, (txt, ok) in enumerate(e["lineas"]):
            t0 = 0.5 + i * 1.3
            if tl < t0:
                continue
            yy = y + 120 + i * 120
            d.text((PX + 60, yy), txt, font=F("titulo", 58), fill=BL)
            if tl > t0 + 0.4:
                mx, my = PX + PW - 90, yy + 40
                if ok:
                    d.line([(mx - 30, my), (mx - 8, my + 24), (mx + 34, my - 26)], fill=NAR, width=12, joint="curve")
                else:
                    d.line([(mx - 28, my - 28), (mx + 28, my + 28)], fill=ROJO, width=12)
                    d.line([(mx - 28, my + 28), (mx + 28, my - 28)], fill=ROJO, width=12)
    elif tipo == "cta":
        k = ease(tl / 0.4)
        # la pregunta en pantalla debe coincidir con la que dice la voz (campo "pregunta": 2 líneas)
        l1, l2 = (e.get("pregunta") or ["¿QUÉ CREES", "QUE PASÓ?"])[:2]
        tam = 150
        while tam > 90 and max(d.textlength(l, font=F("titulo", tam)) for l in (l1, l2)) > 940:
            tam -= 10
        d.text((W / 2, 470 - (1 - k) * 60), l1, font=F("titulo", tam), fill=BL, anchor="mm",
               stroke_width=6, stroke_fill=(0, 0, 0))
        d.text((W / 2, 630 - (1 - k) * 60), l2, font=F("titulo", tam), fill=NAR, anchor="mm",
               stroke_width=6, stroke_fill=(0, 0, 0))
        y = 790
        d.rounded_rectangle([110, y, 970, y + 120], 60, fill=(245, 245, 245))
        d.ellipse([130, y + 20, 210, y + 100], fill=NAR)
        msg = e.get("comentario", "Yo creo que…")[:30]
        vis = msg[:int(max(0, tl - 0.8) * 22)]
        d.text((235, y + 60), vis or "Añade un comentario…", font=F("sans", 34),
               fill=(30, 30, 30) if vis else (140, 140, 140), anchor="lm")
        b = 18 * math.sin(tl * 6)
        d.polygon([(W / 2 - 40, 1000 + b), (W / 2 + 40, 1000 + b), (W / 2, 1060 + b)], fill=NAR)


@lru_cache(None)
def sello_img(texto):
    f = F("titulo", 96)
    tw = int(ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(texto, font=f))
    im = Image.new("RGBA", (tw + 100, 190), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([6, 6, tw + 94, 184], outline=ROJO + (235,), width=12)
    d.text(((tw + 100) / 2, 95), texto, font=f, fill=ROJO + (235,), anchor="mm")
    return im.rotate(10, expand=True, resample=Image.BICUBIC)


# ---------------- subtítulos ----------------
def agrupar(pal):
    grupos, g = [], []
    for p in pal:
        if g and p["t"] - (g[-1]["t"] + g[-1]["d"]) > 0.2:
            grupos.append(g); g = []
        g.append(p)
        if len(g) == 3 or p["w"][-1:] in ".,…?!:;" or len(" ".join(x["w"] for x in g)) > 15:
            grupos.append(g); g = []
    if g:
        grupos.append(g)
    out = []
    for i, g in enumerate(grupos):
        fin = grupos[i + 1][0]["t"] if i + 1 < len(grupos) else g[-1]["t"] + g[-1]["d"] + 0.4
        out.append((g[0]["t"], min(fin, g[-1]["t"] + g[-1]["d"] + 0.6), g))
    return out


def subtitulos(d, grupos, t, clave, ocultar=frozenset()):
    for ini, fin, g in grupos:
        if ini <= t < fin:
            break
    else:
        return
    if ocultar and any(norm(p["w"]) in ocultar for p in g):
        return  # el sticker ya muestra estas palabras: no repetirlas dos veces en pantalla
    palabras = [p["w"].upper() for p in g]
    actual = max([i for i, p in enumerate(g) if p["t"] <= t] or [0])
    # "pop" de la palabra que suena: entra un poco más grande y se asienta (ease-out, 120 ms)
    escala = 1.12 + 0.14 * (1 - ease((t - g[actual]["t"]) / 0.12))
    tam = 112
    while True:
        fn, fa = F("titulo", tam), F("titulo", int(tam * escala))
        anchos = [d.textlength(w, font=fa if i == actual else fn) for i, w in enumerate(palabras)]
        total = sum(anchos) + 28 * (len(palabras) - 1)
        if total < 960 or tam < 60:
            break
        tam -= 8
    x = (W - total) / 2
    for i, w in enumerate(palabras):
        es_clave = norm(w) in clave or any(c.isdigit() for c in w)
        color = NAR if es_clave else BL
        d.text((x, 1420), w, font=fa if i == actual else fn, fill=color, anchor="ls",
               stroke_width=8, stroke_fill=(0, 0, 0))
        x += anchos[i] + 28


# ---------------- audio ----------------
def movavg(x, n):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[n:] - c[:-n]) / n
    return np.concatenate([np.full(n - 1, y[0]), y])


def sfx_whoosh():
    n = int(0.6 * SR); t = np.arange(n) / SR
    ruido = np.random.default_rng(2).standard_normal(n)
    banda = movavg(ruido, 6) - movavg(ruido, 70)
    env = np.minimum(t / 0.38, 1) ** 2 * np.exp(-np.maximum(t - 0.38, 0) * 14)
    return banda * env * 1.6


def sfx_impacto():
    n = int(0.7 * SR); t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (70 - 35 * t) * t) * np.exp(-7 * t)
    clic = np.random.default_rng(3).standard_normal(n) * np.exp(-60 * t) * 0.5
    return (boom + clic) * 0.9


def sfx_tecla():
    n = int(0.03 * SR); t = np.arange(n) / SR
    r = np.random.default_rng(int(time.time() * 1000) % 1000).standard_normal(n)
    return (r - movavg(r, 4)) * np.exp(-250 * t) * 0.35


# ---------------- partitura (skill "soundtrack": música escrita para este video) ----------------
# Re menor. Cada escena = un número entero de tiempos (el tempo se ajusta un poco por escena),
# así cada corte cae en un tiempo fuerte. El corte se marca con cambio de acorde (V → i), no con volumen.
BPM_BASE = 92
ACORDES = {  # (notas del pad en Hz, raíz del bajo en Hz)
    "i": ((146.83, 174.61, 220.00), 73.42),   # Re menor
    "VI": ((116.54, 146.83, 174.61), 58.27),  # Si bemol
    "iv": ((98.00, 116.54, 146.83), 49.00),   # Sol menor
    "V": ((110.00, 138.59, 164.81), 55.00),   # La mayor (dominante, "pide" volver a casa)
}


def tempo_escenas(durs_voz):
    """Duración de cada escena redondeada a tiempos enteros. Devuelve [(n_tiempos, seg_por_tiempo)]."""
    b0 = 60 / BPM_BASE
    out = []
    for d in durs_voz:
        n = max(4, round(d / b0))
        out.append((n, max(d, n * b0) / n))
    return out


def acordes_de(n):
    """Camino armónico dentro de una escena: empieza en i y termina en V (el corte siguiente vuelve a i)."""
    seq = []
    for k in range(n):
        f = k / n
        seq.append("V" if k == n - 1 else "i" if f < 0.5 else "VI" if f < 0.75 else "iv")
    return seq


def _nota_pad(freqs, n, fase0=0.0):
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.6, 0.6):  # dos voces ligeramente desafinadas = pad ancho
            for k in range(1, 6):
                s += np.sin(2 * np.pi * (f + det) * k * t + fase0 * k) / (k * k)
    return s


def partitura(escenas, inicios, tempos, total, i_ruptura):
    n_tot = int(total * SR) + SR
    pad, bajo, bombo, hats, campana = (np.zeros(n_tot) for _ in range(5))
    rng = np.random.default_rng(7)
    ultima = len(escenas) - 1
    tiempos = []  # (t, escena, k, acorde, seg_por_tiempo)
    for i, (n, bs) in enumerate(tempos):
        for k, ac in enumerate(acordes_de(n)):
            tiempos.append((inicios[i] + k * bs, i, k, ac, bs))
    for (tb, i, k, ac, bs) in tiempos:
        a, b = int(tb * SR), int((tb + bs) * SR)
        if a >= n_tot:
            continue
        notas, raiz = ACORDES[ac]
        ruptura = (i == i_ruptura and k >= len(acordes_de(tempos[i][0])) - 2)
        if ruptura:
            continue  # silencio total antes del golpe principal
        # pad: suena todo el video (con fundido corto entre acordes para que no haya clics)
        largo = min(b + int(0.25 * SR), n_tot) - a
        env = np.minimum(1, np.arange(largo) / (0.03 * SR)) * np.minimum(1, (largo - np.arange(largo)) / (0.25 * SR))
        pad[a:a + largo] += _nota_pad(notas, largo) * env
        # bombo suave en cada tiempo (latido); sin acento extra en el corte
        if not (i == 0 and k == 0):
            m = min(int(0.3 * SR), n_tot - a); tt = np.arange(m) / SR
            bombo[a:a + m] += np.sin(2 * np.pi * (85 - 40 * np.minimum(tt / 0.08, 1)) * tt) * np.exp(-14 * tt)
        # bajo: entra en el 5º tiempo (una "barra" después que el latido), en tiempos 1 y 3
        if (i > 0 or k >= 4) and k % 2 == 0 and i != ultima:
            m = min(int(bs * 1.8 * SR), n_tot - a); tt = np.arange(m) / SR
            bajo[a:a + m] += (np.sin(2 * np.pi * raiz * tt) + 0.3 * np.sin(4 * np.pi * raiz * tt)) * \
                np.minimum(1, tt / 0.02) * np.exp(-1.6 * tt)
        # platillo cerrado en contratiempo: desde la escena 3
        if i >= 2 and i != ultima:
            j = int((tb + bs / 2) * SR); m = min(int(0.05 * SR), n_tot - j)
            if m > 0:
                r = rng.standard_normal(m)
                hats[j:j + m] += (r - movavg(r, 3)) * np.exp(-90 * np.arange(m) / SR)
        # campanas (arpegio en corcheas) desde la escena 5 y en el cierre
        if i >= 4:
            for c, mult in enumerate((4, 6, 5, 6)[:2]):
                j = int((tb + c * bs / 2) * SR); m = min(int(0.9 * SR), n_tot - j)
                if m <= 0:
                    continue
                f = notas[[0, 2, 1, 2][(k * 2 + c) % 4]] * 2
                tt = np.arange(m) / SR
                campana[j:j + m] += (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * f * 2.76 * tt)) * \
                    np.exp(-4.5 * tt) * np.minimum(1, tt / 0.004)
    m = (pad / (np.abs(pad).max() + 1e-9) * 0.55 + bajo / (np.abs(bajo).max() + 1e-9) * 0.45 +
         bombo / (np.abs(bombo).max() + 1e-9) * 0.55 + hats / (np.abs(hats).max() + 1e-9) * 0.12 +
         campana / (np.abs(campana).max() + 1e-9) * 0.22)
    t = np.arange(n_tot) / SR
    m *= np.clip(np.minimum(t / 0.8, (total - t) / 2.0), 0, 1)
    return m, [x[0] for x in tiempos]


def revisar_sincronia(mezcla, cortes, total):
    """Revisión automática (skill soundtrack): cada corte debe caer en un ataque del audio (±100 ms)
    y sin un salto de volumen de más de +6 dB respecto al segundo anterior."""
    hop = int(0.01 * SR)
    e = np.sqrt(movavg(mezcla ** 2, hop)[::hop] + 1e-12)
    db = 20 * np.log10(e + 1e-9)
    flujo = np.maximum(np.diff(db, prepend=db[0]), 0)
    ok = True
    for c in cortes:
        if c < 1.0 or c > total - 2.0:
            continue
        i = int(c / 0.01)
        ventana = flujo[max(0, i - 15):i + 16]
        off = (int(np.argmax(ventana)) - min(15, i)) * 10
        nivel = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mezcla[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
        # tras un silencio (ruptura) se compara con el nivel típico de los últimos 4 s
        antes = max(nivel(c - 1.0, c - 0.05), nivel(max(0, c - 4.0), c - 0.05))
        despues = 20 * np.log10(np.sqrt(np.mean(mezcla[int(c * SR):int((c + 0.25) * SR)] ** 2)) + 1e-9)
        salto = despues - antes
        estado = "OK"
        if abs(off) > 100:
            estado = "FUERA DE TIEMPO"; ok = False
        elif salto > 6:
            estado = "SUSTO (+dB)"; ok = False
        print(f"  corte {c:6.2f}s  desfase {off:+4d} ms  salto {salto:+5.1f} dB  {estado}")
    return ok


def poner(pista, s, t):
    i = int(t * SR)
    if i < 0 or i >= len(pista):
        return
    j = min(len(pista), i + len(s))
    pista[i:j] += s[:j - i]


# ---------------- ensamble ----------------
def crear(ruta_guion):
    global CASO
    g = json.loads(Path(ruta_guion).read_text(encoding="utf-8"))
    CASO = str(g.get("caso") or f"{sum(map(ord, g['id'])) % 900 + 100}")
    panel.cache_clear()
    trabajo = RAIZ / "contenido" / "trabajo" / g["id"]; trabajo.mkdir(parents=True, exist_ok=True)
    escenas = g["escenas"]
    nvoz = g.get("voz", "es-MX-JorgeNeural")
    clave = {norm(w) for e in escenas for w in e.get("resaltar", [])}

    t0, palabras, voces, fondos, inicios, durs, tempos = 0.0, [], [], [], [], [], []
    for n, e in enumerate(escenas):
        print(f"Escena {n + 1}/{len(escenas)}: voz + imagen")
        pal, pcm = voz(e["texto"], nvoz, trabajo / f"voz_{n:02d}.mp3")
        nt, bs = tempo_escenas([len(pcm) / SR + 0.25])[0]  # la escena dura tiempos musicales enteros
        dur = nt * bs
        palabras += [{**p, "t": p["t"] + t0} for p in pal]
        voces.append((t0, pcm)); inicios.append(t0); durs.append(dur); tempos.append((nt, bs))
        fondos.append(imagen(e["prompt"], trabajo / f"img_{n:02d}.jpg", 2000 + n))
        t0 += dur
    total = t0
    grupos = agrupar(palabras)

    # ---- audio ----
    vz = np.zeros(int(total * SR) + SR); fx = np.zeros_like(vz)
    for ti, pcm in voces:
        poner(vz, pcm, ti)
    for n, e in enumerate(escenas):
        if n:  # whoosh suave que culmina un poco ANTES del corte (lleva el ojo; el corte lo marca el acorde)
            poner(fx, sfx_whoosh() * 0.45, inicios[n] - 0.5)
        if e.get("sticker"):
            poner(fx, sfx_impacto() * 0.45, inicios[n] + durs[n] * e.get("t_sticker", 0.45))
        if e.get("ov") == "sello":
            poner(fx, sfx_impacto(), inicios[n] + e["t_sello"])
        if e.get("ov") == "expediente":
            nch = sum(len(l) for l in e["lineas"])
            for c in range(nch):
                tt = 0.3 + c / 26
                if tt < durs[n] and e["lineas"]:
                    poner(fx, sfx_tecla(), inicios[n] + tt)
    i_sello = next((i for i, x in enumerate(escenas) if x.get("ov") == "sello"), None)
    i_ruptura = i_sello - 1 if i_sello else -1  # silencio musical justo antes del sello
    mu, tiempos_musica = partitura(escenas, inicios, tempos, total, i_ruptura)
    mu = np.pad(mu, (0, max(0, len(vz) - len(mu))))[:len(vz)]
    env_voz = movavg(np.abs(vz), int(0.3 * SR))
    duck = 1 - 0.5 * np.clip(env_voz / (env_voz.max() * 0.25 + 1e-9), 0, 1)
    fondo = mu / (np.abs(mu).max() + 1e-9) * 0.30 * duck + fx * 0.35  # música + efectos (sin voz)
    mezcla = vz / (np.abs(vz).max() + 1e-9) * 0.9 + fondo
    mezcla = mezcla[:int(total * SR)]
    pico = np.abs(mezcla).max() + 1e-9
    mezcla = mezcla / pico * 0.95
    # se revisa la pista de música+efectos: la voz que vuelve tras una pausa es natural, no un "susto"
    print("Revisión de sincronía música/cortes:")
    sincro_ok = revisar_sincronia(fondo[:int(total * SR)] / pico * 0.95, inicios[1:], total)
    print("  →", "TODO EN TIEMPO" if sincro_ok else "HAY CORTES PARA REVISAR")
    beats = np.array(tiempos_musica)
    wav = trabajo / "audio.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mezcla * 32767).astype(np.int16).tobytes())

    # ---- video ----
    salida_dir = RAIZ / "contenido" / "videos"; salida_dir.mkdir(parents=True, exist_ok=True)
    salida = salida_dir / f"{g['id']}.mp4"
    proc = subprocess.Popen([FF, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                             "-r", str(FPS), "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset", "medium",
                             # 9 Mbps (~70 MB por minuto): buena fuente para que Instagram recomprima bien y bajo
                             # el límite de 100 MB de GitHub. A Telegram se le manda una vista previa (comun.tg_video).
                             "-crf", "18", "-maxrate", "9M", "-bufsize", "18M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest",
                             "-movflags", "+faststart", str(salida)], stdin=subprocess.PIPE)
    viñeta, granos = capa_viñeta(), capas_grano()
    negro = Image.new("RGB", (W, H)); blanco = Image.new("RGB", (W, H), BL)
    m_grano = Image.new("L", (W, H), 10)  # grano sutil: textura de película sin ensuciar
    nframes = int(total * FPS)
    lado_sticker = 1
    for f in range(nframes):
        t = f / FPS
        n = max(i for i in range(len(escenas)) if inicios[i] <= t)
        e, tl, dur = escenas[n], t - inicios[n], durs[n]
        # fondo con movimiento + golpe de zoom al entrar
        bg = fondos[n]; bw, bh = bg.size
        k = tl / dur
        z = [1 + 0.06 * k, 1.06 - 0.06 * k, 1.03, 1.03][n % 4]
        z *= 1 + 0.04 * (1 - ease(tl / 0.25))
        # pulso visual con cada latido de la música (capa "ambiental", casi imperceptible)
        ib = np.searchsorted(beats, t, side="right") - 1
        pulso = math.exp(-(t - beats[ib]) / 0.15) if ib >= 0 else 0.0
        z *= 1 + 0.008 * pulso
        cw, ch = bw / z, bh / z
        px = [0.5, 0.5, k, 1 - k][n % 4]
        x0, y0 = (bw - cw) * px, (bh - ch) / 2
        fr = bg.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
        fr.paste(negro, (0, 0), viñeta)
        fr.paste(granos[f % len(granos)], (0, 0), m_grano)
        # sin flash en cada corte (se ve barato); un solo destello en el golpe del sello
        if e.get("ov") == "sello" and 0 <= tl - e["t_sello"] < 0.1:
            fr.paste(blanco, (0, 0), Image.new("L", (W, H), int(90 * (1 - (tl - e["t_sello"]) / 0.1))))
        d = ImageDraw.Draw(fr)
        # cabecera: REC late con la música + marca del canal (sirve de firma si repostean el video)
        if pulso > 0.25:
            d.ellipse([60, 92, 84, 116], fill=ROJO)
        d.text((100, 104), "REC", font=F("mono", 30), fill=BL, anchor="lm")
        d.text((W - 60, 104), f"ARCHIVO OCULTO · {CASO}", font=F("mono", 30), fill=GRIS, anchor="rm")
        dibujar(fr, d, e, tl, dur)
        ocultar = frozenset()
        if e.get("sticker"):
            ts = dur * e.get("t_sticker", 0.45)
            if tl >= ts:
                st = sticker(e["sticker"], e.get("sticker_rojo", False))
                cx = 680 if n % 2 == 0 else 400
                ajuste = min(1.0, (W - 220) / (st.width * 1.04))  # stickers largos se achican para caber
                mitad = st.width * 1.04 * ajuste / 2  # tamaño máximo durante el rebote
                # margen derecho amplio: ahí van los botones de Instagram (me gusta, comentar…)
                cx = min(max(cx, 60 + mitad), W - 160 - mitad)
                pegar_escalado(fr, st, cx, 1150, pop((tl - ts) / 0.35) * ajuste)
                ocultar = frozenset(norm(w) for w in e["sticker"].split() if len(norm(w)) > 3)
        subtitulos(d, grupos, t, clave, ocultar)
        d.rectangle([0, H - 14, int(W * t / total), H], fill=NAR)
        proc.stdin.write(fr.tobytes())
        if f % 150 == 0:
            print(f"  fotograma {f}/{nframes}")
    proc.stdin.close(); proc.wait()
    # portada del Reel: el gancho ya completo (número arriba + sticker), no el fotograma 0 a medio animar
    e0 = escenas[0]
    portada = durs[0] * e0.get("t_sticker", 0.45) + 0.6 if e0.get("sticker") else min(durs[0] - 0.3, 2.0)
    g["portada_ms"] = int(min(portada, durs[0] - 0.3) * 1000)
    Path(ruta_guion).write_text(json.dumps(g, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    caption = g["descripcion"] + "\n\n" + " ".join(g["hashtags"])
    (salida_dir / f"{g['id']}.txt").write_text(g["titulo"] + "\n\n" + caption, encoding="utf-8")
    print(f"\n✅ Video listo: {salida}  ({total:.1f} s)")
    return salida


if __name__ == "__main__":
    crear(sys.argv[1])
