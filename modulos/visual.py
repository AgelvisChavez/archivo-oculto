"""Módulo 4 – Generador visual.

Convierte un guion (JSON) en un Reel vertical 9:16 listo para publicar:
voz IA + imágenes IA con movimiento + subtítulos animados + música libre + etiqueta IA.

Uso:  python -m modulos.visual contenido/guiones/<id>.json
"""
import asyncio, json, os, random, subprocess, sys, time, urllib.parse
from pathlib import Path

import requests
import edge_tts
import edge_tts.communicate as _etc
import ssl as _ssl

# Si hay un certificado de proxy (servidores en la nube), úsalo para la voz
if os.environ.get("SSL_CERT_FILE") and Path(os.environ["SSL_CERT_FILE"]).exists():
    _etc._SSL_CTX = _ssl.create_default_context(cafile=os.environ["SSL_CERT_FILE"])

RAIZ = Path(__file__).resolve().parent.parent
W, H, FPS = 1080, 1920, 30
FUENTE = "Anton"


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"Error en comando: {' '.join(cmd[:6])}...\n{r.stderr[-1500:]}")
    return r.stdout


def duracion(archivo):
    return float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                     "-of", "csv=p=0", str(archivo)]).strip())


# ---------------- VOZ ----------------
async def _voz(texto, voz, salida, velocidad):
    com = edge_tts.Communicate(texto, voz, rate=velocidad, boundary="WordBoundary")
    palabras = []
    with open(salida, "wb") as f:
        async for c in com.stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"] == "WordBoundary":
                palabras.append({"t": c["offset"] / 1e7, "d": c["duration"] / 1e7, "w": c["text"]})
    return palabras


def generar_voz(texto, voz, salida, velocidad="+12%"):
    for intento in range(4):
        try:
            return asyncio.run(_voz(texto, voz, salida, velocidad))
        except Exception as e:  # la red a veces falla
            print("  reintento voz:", e); time.sleep(3)
    raise RuntimeError("No se pudo generar la voz")


# ---------------- IMÁGENES ----------------
ESTILO = ", vertical 9:16, cinematic photography, dramatic lighting, high detail, no text, no watermark"


def imagen_fal(prompt, salida):
    r = requests.post("https://fal.run/fal-ai/flux/schnell",
                      headers={"Authorization": f"Key {os.environ['FAL_KEY']}"},
                      json={"prompt": prompt + ESTILO, "image_size": {"width": 1080, "height": 1920},
                            "num_inference_steps": 4}, timeout=120)
    r.raise_for_status()
    url = r.json()["images"][0]["url"]
    Path(salida).write_bytes(requests.get(url, timeout=60).content)


def imagen_gratis(prompt, salida, semilla):
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt + ESTILO) +
           f"?width=1080&height=1920&nologo=true&seed={semilla}")
    for intento in range(5):
        try:
            r = requests.get(url, timeout=180)
            if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
                crudo = Path(salida).with_suffix(".raw.jpg")
                crudo.write_bytes(r.content)
                # recorta el borde inferior (marca de agua) y lleva a 1080x1920
                sh(["ffmpeg", "-y", "-v", "error", "-i", str(crudo), "-vf",
                    "crop=iw*0.9:ih*0.9:(iw-iw*0.9)/2:0,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
                    "-q:v", "2", str(salida)])
                crudo.unlink()
                return
            print("  reintento imagen, código", r.status_code)
        except Exception as e:
            print("  reintento imagen:", e)
        time.sleep(5 + intento * 5)
    raise RuntimeError("No se pudo generar la imagen")


def generar_imagen(prompt, salida, semilla):
    if os.environ.get("FAL_KEY"):
        imagen_fal(prompt, salida)
    else:
        imagen_gratis(prompt, salida, semilla)


# ---------------- MOVIMIENTO (Ken Burns) ----------------
def clip_movimiento(img, dur, salida, n):
    frames = int(dur * FPS) + 1
    modos = [
        f"z='1+0.18*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'",          # acercar
        f"z='1.18-0.18*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'",       # alejar
        f"z='1.15':x='(iw-iw/zoom)*on/{frames}':y='ih/2-(ih/zoom/2)'",                # paneo derecha
        f"z='1.15':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)'",            # paneo izquierda
    ]
    zp = modos[n % len(modos)]
    sh(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", str(img), "-vf",
        f"scale=2160:3840,zoompan={zp}:d={frames}:s={W}x{H}:fps={FPS},"
        "eq=contrast=1.06:saturation=0.9,vignette=PI/5,format=yuv420p",
        "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", str(salida)])


# ---------------- MÚSICA (generada, 100% libre de derechos) ----------------
def musica_ambiente(dur, salida):
    """Crea un fondo oscuro de suspenso sintetizado aquí mismo: no tiene copyright de nadie."""
    sh(["ffmpeg", "-y", "-v", "error",
        "-f", "lavfi", "-i", f"sine=frequency=55:duration={dur}",
        "-f", "lavfi", "-i", f"sine=frequency=82.41:duration={dur}",
        "-f", "lavfi", "-i", f"sine=frequency=110.5:duration={dur}",
        "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.4:duration={dur}",
        "-filter_complex",
        "[0]volume=0.5,tremolo=f=0.15:d=0.6[a];[1]volume=0.3,tremolo=f=0.11:d=0.7[b];"
        "[2]volume=0.12,tremolo=f=0.23:d=0.9[c];[3]lowpass=f=300,volume=0.35[d];"
        f"[a][b][c][d]amix=inputs=4:normalize=0,aecho=0.8:0.7:900:0.4,"
        f"afade=t=in:d=2,afade=t=out:st={max(dur-2.5,0)}:d=2.5,volume=0.5[m]",
        "-map", "[m]", "-ar", "44100", str(salida)])


# ---------------- SUBTÍTULOS ----------------
def _t(s):
    h, s = divmod(s, 3600); m, s = divmod(s, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def subtitulos_ass(palabras, salida):
    """Subtítulos grandes, 1-3 palabras a la vez, la palabra que suena en amarillo con 'pop'."""
    cab = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,{FUENTE},120,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,7,4,5,60,60,0,1
Style: IA,DejaVu Sans,30,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,3,2,0,9,30,30,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    # agrupa en bloques de hasta 3 palabras (corta en puntuación)
    grupos, g = [], []
    for k, p in enumerate(palabras):
        if g and p["t"] - (g[-1]["t"] + g[-1]["d"]) > 0.2:  # pausa = fin de frase
            grupos.append(g); g = []
        g.append(p)
        if len(g) == 3 or p["w"][-1:] in ".,…?!:;" or len(" ".join(x["w"] for x in g)) > 16:
            grupos.append(g); g = []
    if g:
        grupos.append(g)
    lineas = []
    for gi, g in enumerate(grupos):
        fin_grupo = grupos[gi + 1][0]["t"] if gi + 1 < len(grupos) else g[-1]["t"] + g[-1]["d"] + 0.4
        for i, p in enumerate(g):
            ini = p["t"]
            fin = g[i + 1]["t"] if i + 1 < len(g) else fin_grupo
            if fin - ini > 1.2 and i + 1 == len(g):
                fin = ini + max(p["d"] + 0.3, 0.5)
            txt = []
            for j, q in enumerate(g):
                w = q["w"].upper().replace("{", "").replace("}", "")
                if j == i:
                    txt.append(r"{\c&H00E5FF&\fscx112\fscy112}" + w + r"{\c&HFFFFFF&\fscx100\fscy100}")
                else:
                    txt.append(w)
            pos = r"{\pos(540,1240)}" + (r"{\fad(60,0)}" if i == 0 else "")
            lineas.append(f"Dialogue: 0,{_t(ini)},{_t(fin)},Sub,,0,0,0,,{pos}{' '.join(txt)}")
    total = palabras[-1]["t"] + palabras[-1]["d"] + 2
    lineas.append(f"Dialogue: 1,{_t(0)},{_t(total)},IA,,0,0,0,,Contenido creado con IA")
    Path(salida).write_text(cab + "\n".join(lineas) + "\n", encoding="utf-8")


# ---------------- ENSAMBLE ----------------
def crear_video(ruta_guion):
    guion = json.loads(Path(ruta_guion).read_text(encoding="utf-8"))
    trabajo = RAIZ / "contenido" / "trabajo" / guion["id"]
    trabajo.mkdir(parents=True, exist_ok=True)
    voz = guion.get("voz", "es-MX-JorgeNeural")
    PAUSA = 0.25

    todas, t0, clips, audios = [], 0.0, [], []
    for n, esc in enumerate(guion["escenas"]):
        print(f"Escena {n+1}/{len(guion['escenas'])}")
        a = trabajo / f"voz_{n:02d}.mp3"
        pal = generar_voz(esc["texto"], voz, a)
        d = duracion(a) + PAUSA
        for p in pal:
            todas.append({**p, "t": p["t"] + t0})
        img = trabajo / f"img_{n:02d}.jpg"
        if not img.exists():
            generar_imagen(esc["prompt"], img, semilla=1000 + n)
        c = trabajo / f"clip_{n:02d}.mp4"
        clip_movimiento(img, d, c, n)
        clips.append(c); audios.append((a, d)); t0 += d

    # une voces con pausas
    lista_a = trabajo / "audios.txt"
    partes = []
    for i, (a, d) in enumerate(audios):
        pa = trabajo / f"vozp_{i:02d}.wav"
        sh(["ffmpeg", "-y", "-v", "error", "-i", str(a), "-af", f"apad=whole_dur={d:.3f}", "-ar", "44100", "-ac", "2", str(pa)])
        partes.append(f"file '{pa.name}'")
    lista_a.write_text("\n".join(partes))
    voz_total = trabajo / "voz_total.wav"
    sh(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lista_a), str(voz_total)])

    lista_v = trabajo / "clips.txt"
    lista_v.write_text("\n".join(f"file '{c.name}'" for c in clips))
    video_mudo = trabajo / "video_mudo.mp4"
    sh(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lista_v), "-c", "copy", str(video_mudo)])

    total = duracion(voz_total)
    musica = trabajo / "musica.wav"
    musica_ambiente(total + 1, musica)
    ass = trabajo / "subs.ass"
    subtitulos_ass(todas, ass)

    salida_dir = RAIZ / "contenido" / "videos"; salida_dir.mkdir(parents=True, exist_ok=True)
    salida = salida_dir / f"{guion['id']}.mp4"
    fuentes_dir = RAIZ / "assets" / "fonts"
    sh(["ffmpeg", "-y", "-v", "error", "-i", str(video_mudo), "-i", str(voz_total), "-i", str(musica),
        "-filter_complex",
        f"[0:v]ass={ass}:fontsdir={fuentes_dir}[v];"
        "[1:a]loudnorm=I=-14:TP=-1.5,asplit[vz][vzk];[2:a]volume=0.35[mu];"
        "[mu][vzk]sidechaincompress=threshold=0.05:ratio=6:release=400[duck];"
        "[vz][duck]amix=inputs=2:normalize=0[a]",
        "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-profile:v", "high", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", str(salida)])

    # texto de publicación
    caption = guion["descripcion"] + "\n\n" + " ".join(guion["hashtags"])
    (salida_dir / f"{guion['id']}.txt").write_text(guion["titulo"] + "\n\n" + caption, encoding="utf-8")
    print(f"\n✅ Video listo: {salida}  ({total:.1f} s)")
    return salida


if __name__ == "__main__":
    crear_video(sys.argv[1])
