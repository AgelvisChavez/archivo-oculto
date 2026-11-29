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
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

FF = imageio_ffmpeg.get_ffmpeg_exe()
RAIZ = Path(__file__).resolve().parent.parent
W, H, FPS, SR = 1080, 1920, 30, 44100
NAR, ROJO, BL, GRIS = (255, 122, 26), (230, 45, 45), (255, 255, 255), (170, 170, 175)
SOBRE = 1.15  # margen para el movimiento de cámara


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
            return pal, np.frombuffer(pcm, dtype=np.float32).copy()
        except Exception as e:
            print("  reintento voz:", e); time.sleep(3)
    raise RuntimeError("No se pudo generar la voz")


# ---------------- imágenes ----------------
ESTILO = ", vertical 9:16, cinematic photography, dramatic lighting, dark moody, high detail, no text, no watermark"


def imagen(prompt, ruta, semilla):
    bw, bh = int(W * SOBRE), int(H * SOBRE)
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
        im = im.crop((0, 0, im.width, int(im.height * 0.9)))  # quita marca de agua inferior
    else:  # respaldo: degradado oscuro (los gráficos siguen funcionando)
        im = Image.linear_gradient("L").resize((64, 64)).convert("RGB")
    esc = max(bw / im.width, bh / im.height)
    im = im.resize((math.ceil(im.width * esc), math.ceil(im.height * esc)), Image.LANCZOS)
    x, y = (im.width - bw) // 2, (im.height - bh) // 2
    im = im.crop((x, y, x + bw, y + bh))
    im = ImageEnhance.Color(im).enhance(0.7)
    im = ImageEnhance.Contrast(im).enhance(1.12)
    return ImageEnhance.Brightness(im).enhance(0.62)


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
    d.rounded_rectangle([0, 0, w - 1, h - 1], 24, fill=(12, 12, 15, 215), outline=NAR + (210,), width=3)
    d.rounded_rectangle([3, 3, w - 4, 62], 22, fill=(30, 30, 35, 240))
    d.rectangle([3, 40, w - 4, 62], fill=(30, 30, 35, 240))
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse([24 + i * 32, 22, 42 + i * 32, 40], fill=c)
    d.text((w / 2, 32), titulo, font=F("mono", 28), fill=GRIS, anchor="mm")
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
    if x < 0.6:
        return ease(x / 0.6) * 1.12
    return 1.12 - 0.12 * ease((x - 0.6) / 0.4)


# ---------------- gráficos por escena ----------------
PX, PY, PW = 90, 300, 900


def ov_panel(fr, d, titulo, h, tl):
    dy = int((1 - ease(tl / 0.35)) * 80)
    fr.paste(panel(PW, h, titulo), (PX, PY + dy), panel(PW, h, titulo))
    return PY + dy


def dibujar(fr, d, e, tl, dur):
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
        d.text((base[0] + 28, base[1]), "FT. LAUDERDALE", font=F("mono", 30), fill=BL, anchor="lm")
        if tl > 0.8:
            d.ellipse([cayos[0] - 12, cayos[1] - 12, cayos[0] + 12, cayos[1] + 12], outline=GRIS, width=4)
            d.text((cayos[0] + 26, cayos[1]), "CAYOS (CREÍA)", font=F("mono", 30), fill=GRIS, anchor="lm")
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
            d.text((real[0], real[1] - 60), "¿AQUÍ?", font=F("titulo", 56), fill=NAR, anchor="mm")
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
        pts = [(PX + 180, y + 470), (PX + 640, y + 170), (PX + 560, y + 560)]
        noms = ["FLORIDA", "BERMUDAS", "PUERTO RICO"]
        k = ease((tl - 0.3) / 1.6)
        for i in range(3):
            a, b = pts[i], pts[(i + 1) % 3]
            seg = min(max(k * 3 - i, 0), 1)
            if seg > 0:
                d.line([a, (a[0] + (b[0] - a[0]) * seg, a[1] + (b[1] - a[1]) * seg)], fill=ROJO, width=7)
        for p, nmb in zip(pts, noms):
            d.ellipse([p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10], fill=BL)
            d.text((p[0], p[1] + 36), nmb, font=F("mono", 28), fill=GRIS, anchor="mm")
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
        d.text((W / 2, 470 - (1 - k) * 60), "¿QUÉ CREES", font=F("titulo", 150), fill=BL, anchor="mm",
               stroke_width=6, stroke_fill=(0, 0, 0))
        d.text((W / 2, 630 - (1 - k) * 60), "QUE PASÓ?", font=F("titulo", 150), fill=NAR, anchor="mm",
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


def subtitulos(d, grupos, t, clave):
    for ini, fin, g in grupos:
        if ini <= t < fin:
            break
    else:
        return
    palabras = [p["w"].upper() for p in g]
    actual = max([i for i, p in enumerate(g) if p["t"] <= t] or [0])
    tam = 112
    while True:
        fn, fa = F("titulo", tam), F("titulo", int(tam * 1.12))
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


def musica(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    m = (0.45 * np.sin(2 * np.pi * 55 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t)) +
         0.25 * np.sin(2 * np.pi * 82.4 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t + 1)) +
         0.10 * np.sin(2 * np.pi * 164.8 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t)))
    marron = np.cumsum(np.random.default_rng(4).standard_normal(n)) * 0.02
    marron = marron - movavg(marron, 2000)
    m += marron * 0.6
    # latido (sube de intensidad hacia el final)
    lat = np.zeros(n)
    k = int(0.18 * SR); tk = np.arange(k) / SR
    golpe = np.sin(2 * np.pi * 48 * tk) * np.exp(-22 * tk)
    paso = 60 / 72
    for b in np.arange(0.5, dur, paso):
        for off, v in ((0, 1.0), (0.22, 0.6)):
            i = int((b + off) * SR)
            if i + k < n:
                lat[i:i + k] += golpe * v * (0.4 + 0.6 * b / dur)
    m += lat * 0.9
    fade = np.minimum(1, np.minimum(t / 1.5, (dur - t) / 2.0))
    return m * np.clip(fade, 0, 1)


def poner(pista, s, t):
    i = int(t * SR)
    if i < 0 or i >= len(pista):
        return
    j = min(len(pista), i + len(s))
    pista[i:j] += s[:j - i]


# ---------------- ensamble ----------------
def crear(ruta_guion):
    g = json.loads(Path(ruta_guion).read_text(encoding="utf-8"))
    trabajo = RAIZ / "contenido" / "trabajo" / g["id"]; trabajo.mkdir(parents=True, exist_ok=True)
    escenas = g["escenas"]
    nvoz = g.get("voz", "es-MX-JorgeNeural")
    clave = {norm(w) for e in escenas for w in e.get("resaltar", [])}

    t0, palabras, voces, fondos, inicios, durs = 0.0, [], [], [], [], []
    for n, e in enumerate(escenas):
        print(f"Escena {n + 1}/{len(escenas)}: voz + imagen")
        pal, pcm = voz(e["texto"], nvoz, trabajo / f"voz_{n:02d}.mp3")
        dur = len(pcm) / SR + 0.3
        palabras += [{**p, "t": p["t"] + t0} for p in pal]
        voces.append((t0, pcm)); inicios.append(t0); durs.append(dur)
        fondos.append(imagen(e["prompt"], trabajo / f"img_{n:02d}.jpg", 2000 + n))
        t0 += dur
    total = t0
    grupos = agrupar(palabras)

    # ---- audio ----
    vz = np.zeros(int(total * SR) + SR); fx = np.zeros_like(vz)
    for ti, pcm in voces:
        poner(vz, pcm, ti)
    for n, e in enumerate(escenas):
        if n:
            poner(fx, sfx_whoosh(), inicios[n] - 0.38)
        if e.get("sticker"):
            poner(fx, sfx_impacto() * 0.7, inicios[n] + durs[n] * e.get("t_sticker", 0.45))
        if e.get("ov") == "sello":
            poner(fx, sfx_impacto(), inicios[n] + e["t_sello"])
        if e.get("ov") == "expediente":
            nch = sum(len(l) for l in e["lineas"])
            for c in range(nch):
                tt = 0.3 + c / 26
                if tt < durs[n] and e["lineas"]:
                    poner(fx, sfx_tecla(), inicios[n] + tt)
    mu = musica(len(vz) / SR)
    env_voz = movavg(np.abs(vz), int(0.3 * SR))
    duck = 1 - 0.55 * np.clip(env_voz / (env_voz.max() * 0.25 + 1e-9), 0, 1)
    mezcla = vz / (np.abs(vz).max() + 1e-9) * 0.9 + mu / (np.abs(mu).max() + 1e-9) * 0.22 * duck + fx * 0.35
    mezcla = mezcla[:int(total * SR)]
    mezcla = mezcla / (np.abs(mezcla).max() + 1e-9) * 0.95
    wav = trabajo / "audio.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mezcla * 32767).astype(np.int16).tobytes())

    # ---- video ----
    salida_dir = RAIZ / "contenido" / "videos"; salida_dir.mkdir(parents=True, exist_ok=True)
    salida = salida_dir / f"{g['id']}.mp4"
    proc = subprocess.Popen([FF, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                             "-r", str(FPS), "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset", "medium",
                             "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest",
                             "-movflags", "+faststart", str(salida)], stdin=subprocess.PIPE)
    viñeta, granos = capa_viñeta(), capas_grano()
    negro = Image.new("RGB", (W, H)); blanco = Image.new("RGB", (W, H), BL)
    m_grano = Image.new("L", (W, H), 16)
    nframes = int(total * FPS)
    lado_sticker = 1
    for f in range(nframes):
        t = f / FPS
        n = max(i for i in range(len(escenas)) if inicios[i] <= t)
        e, tl, dur = escenas[n], t - inicios[n], durs[n]
        # fondo con movimiento + golpe de zoom al entrar
        bg = fondos[n]; bw, bh = bg.size
        k = tl / dur
        z = [1 + 0.12 * k, 1.12 - 0.12 * k, 1.06, 1.06][n % 4]
        z *= 1 + 0.08 * (1 - ease(tl / 0.25))
        cw, ch = bw / z, bh / z
        px = [0.5, 0.5, k, 1 - k][n % 4]
        x0, y0 = (bw - cw) * px, (bh - ch) / 2
        fr = bg.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
        fr.paste(negro, (0, 0), viñeta)
        fr.paste(granos[f % len(granos)], (0, 0), m_grano)
        if tl < 0.12:
            fr.paste(blanco, (0, 0), Image.new("L", (W, H), int(110 * (1 - tl / 0.12))))
        d = ImageDraw.Draw(fr)
        # cabecera
        if int(t * 2) % 2 == 0:
            d.ellipse([60, 92, 84, 116], fill=ROJO)
        d.text((100, 104), "REC", font=F("mono", 30), fill=BL, anchor="lm")
        d.text((W - 60, 104), "EXPEDIENTE 019", font=F("mono", 30), fill=GRIS, anchor="rm")
        dibujar(fr, d, e, tl, dur)
        if e.get("sticker"):
            ts = dur * e.get("t_sticker", 0.45)
            if tl >= ts:
                st = sticker(e["sticker"], e.get("sticker_rojo", False))
                cx = 700 if n % 2 == 0 else 380
                mitad = st.width * 1.12 / 2  # tamaño máximo durante el rebote
                cx = min(max(cx, 30 + mitad), W - 30 - mitad)
                pegar_escalado(fr, st, cx, 1150, pop((tl - ts) / 0.35))
        subtitulos(d, grupos, t, clave)
        d.rectangle([0, H - 14, int(W * t / total), H], fill=NAR)
        proc.stdin.write(fr.tobytes())
        if f % 150 == 0:
            print(f"  fotograma {f}/{nframes}")
    proc.stdin.close(); proc.wait()
    caption = g["descripcion"] + "\n\n" + " ".join(g["hashtags"])
    (salida_dir / f"{g['id']}.txt").write_text(g["titulo"] + "\n\n" + caption, encoding="utf-8")
    print(f"\n✅ Video listo: {salida}  ({total:.1f} s)")
    return salida


if __name__ == "__main__":
    crear(sys.argv[1])
