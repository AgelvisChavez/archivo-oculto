"""Reel de ciencia y espacio con animación 3D (Blender), sin imágenes IA.

Para cada escena del guion: voz IA (edge-tts) -> toma 3D renderizada en Blender (modulos/escenas3d.py)
con la duración exacta de esa frase. Luego une todo con subtítulos animados, brillo (bloom),
música de fondo sintetizada y la etiqueta de contenido IA.

Uso:  python -m modulos.espacio3d contenido/guiones/<id>.json [--rapido]
      --rapido: resolución y muestras bajas, para revisar el ritmo antes del render final.
"""
import json, os, subprocess, sys, time
from pathlib import Path

import numpy as np

from modulos import motion
from modulos.visual import musica_ambiente, _t

RAIZ = Path(__file__).resolve().parent.parent
W, H, FPS, SR = 1080, 1920, 24, motion.SR
FF = "ffmpeg"
COLA_ESCENA = 0.25   # silencio después de cada frase
COLA_FINAL = 1.6     # el último plano se queda un poco más


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"Falló: {' '.join(map(str, cmd[:8]))}\n{r.stderr[-2000:]}")
    return r.stdout


def norm(w):
    return motion.norm(w)


# ---------------- subtítulos ----------------
def subtitulos(palabras, resaltar, salida, total):
    """1-3 palabras a la vez, grandes, en el tercio inferior (fuera de los botones de Instagram).
    La palabra que suena crece un poco; las palabras clave salen en naranja."""
    cab = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Anton,104,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,6,3,5,60,60,0,1
Style: IA,DejaVu Sans,28,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,3,2,0,9,30,30,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    grupos, g = [], []
    for p in palabras:
        if g and p["t"] - (g[-1]["t"] + g[-1]["d"]) > 0.25:
            grupos.append(g); g = []
        g.append(p)
        if len(g) == 3 or p["w"][-1:] in ".,…?!:;" or len(" ".join(x["w"] for x in g)) > 15:
            grupos.append(g); g = []
    if g:
        grupos.append(g)
    lin = []
    for gi, g in enumerate(grupos):
        fin_g = min(grupos[gi + 1][0]["t"] if gi + 1 < len(grupos) else total, g[-1]["t"] + g[-1]["d"] + 0.6)
        for i, p in enumerate(g):
            ini = p["t"]
            fin = g[i + 1]["t"] if i + 1 < len(g) else fin_g
            partes = []
            for j, q in enumerate(g):
                w = q["w"].upper().replace("{", "").replace("}", "")
                color = r"\c&H1A7AFF&" if q.get("clave") else r"\c&HFFFFFF&"
                if j == i:
                    partes.append("{" + color + r"\fscx114\fscy114}" + w + r"{\fscx100\fscy100}")
                else:
                    partes.append("{" + color + "}" + w)
            efecto = r"{\pos(540,1330)" + (r"\fad(70,0)\t(0,90,\fscx106\fscy106)\t(90,160,\fscx100\fscy100)" if i == 0 else "") + "}"
            lin.append(f"Dialogue: 0,{_t(ini)},{_t(fin)},Sub,,0,0,0,,{efecto}{' '.join(partes)}")
    lin.append(f"Dialogue: 1,{_t(0)},{_t(total)},IA,,0,0,0,,Animación creada con IA")
    Path(salida).write_text(cab + "\n".join(lin) + "\n", encoding="utf-8")


# ---------------- render 3D ----------------
def render_escena(i, esc, dur, carpeta, rapido):
    salida = carpeta / f"esc_{i:02d}"
    frames = max(int(round(dur * FPS)), 2)
    hecho = salida / "listo.json"
    cfg = {"toma": esc["toma"], "dur": dur, "fps": FPS, "salida": str(salida), "semilla": i + 1,
           "res": [270, 480] if rapido else [540, 960], "muestras": 2 if rapido else 8}
    if hecho.exists() and json.loads(hecho.read_text()) == cfg and len(list(salida.glob("f_*.png"))) >= frames:
        print(f"  escena {i + 1}: ya renderizada"); return salida
    t = time.time()
    r = subprocess.run([sys.executable, "-m", "modulos.escenas3d", json.dumps(cfg)], cwd=RAIZ,
                       capture_output=True, text=True)
    if r.returncode != 0 or len(list(salida.glob("f_*.png"))) < frames:
        raise RuntimeError(f"Blender falló en la escena {i + 1}:\n{(r.stdout + r.stderr)[-2500:]}")
    hecho.write_text(json.dumps(cfg))
    print(f"  escena {i + 1}: {esc['toma']['tipo']}, {frames} fotogramas en {time.time() - t:.0f} s")
    return salida


def clip(carpeta_frames, dur, salida):
    """PNG -> clip 1080x1920 con brillo (bloom), viñeta y grano fino; fundido corto de entrada."""
    # el brillo se mezcla en RGB (en YUV tiñe todo de morado)
    vf = (f"scale={W}:{H}:flags=lanczos,unsharp=5:5:0.6,format=gbrp,split[a][b];"
          "[b]curves=all='0/0 0.55/0 1/1',gblur=sigma=28[g];"
          "[a][g]blend=all_mode=screen:all_opacity=0.65,"
          "vignette=PI/5,"
          f"fade=t=in:st=0:d=0.12,format=yuv420p")
    sh([FF, "-y", "-v", "error", "-framerate", str(FPS), "-i", str(carpeta_frames / "f_%04d.png"),
        "-filter_complex", vf, "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-r", str(FPS), str(salida)])


# ---------------- sonido ----------------
def whoosh(n=int(0.35 * SR)):
    r = np.random.default_rng(3).standard_normal(n).astype(np.float32)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    r = np.convolve(r, np.ones(40) / 40, mode="same")
    return (r * env * 0.35).astype(np.float32)


def crear(ruta_guion, rapido=False):
    g = json.loads(Path(ruta_guion).read_text(encoding="utf-8"))
    vid = g["id"]
    trabajo = RAIZ / "contenido/trabajo" / vid; trabajo.mkdir(parents=True, exist_ok=True)
    salida_final = RAIZ / "contenido/videos" / f"{vid}{'-rapido' if rapido else ''}.mp4"
    salida_final.parent.mkdir(parents=True, exist_ok=True)
    voz_nombre = g.get("voz", "es-MX-JorgeNeural")

    print("1/4 Voz")
    escenas = g["escenas"]
    pcms, pals, durs = [], [], []
    for i, e in enumerate(escenas):
        pal, pcm = motion.voz(e["texto"], voz_nombre, trabajo / f"voz_{i:02d}.mp3")
        cola = COLA_FINAL if i == len(escenas) - 1 else COLA_ESCENA
        dur = round((len(pcm) / SR + cola) * FPS) / FPS  # duración en fotogramas enteros
        claves = {norm(w) for w in e.get("resaltar", [])}
        for p in pal:
            p["clave"] = norm(p["w"]) in claves
        pcms.append(pcm); pals.append(pal); durs.append(dur)
    inicios = np.concatenate([[0], np.cumsum(durs)[:-1]])
    total = float(sum(durs))
    print(f"   duración total {total:.1f} s")

    print("2/4 Animación 3D (Blender)")
    clips = []
    for i, e in enumerate(escenas):
        carpeta = render_escena(i, e, durs[i], trabajo, rapido)
        c = trabajo / f"clip_{i:02d}.mp4"; clip(carpeta, durs[i], c); clips.append(c)
    lista = trabajo / "clips.txt"
    lista.write_text("".join(f"file '{c.as_posix()}'\n" for c in clips))
    mudo = trabajo / "mudo.mp4"
    sh([FF, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", str(mudo)])

    print("3/4 Audio")
    n = int((total + 0.1) * SR)
    voz = np.zeros(n, np.float32); sfx = np.zeros(n, np.float32)
    palabras = []
    for i in range(len(escenas)):
        a = int(inicios[i] * SR)
        voz[a:a + len(pcms[i])] += pcms[i][: n - a]
        palabras += [{**p, "t": p["t"] + inicios[i]} for p in pals[i]]
        if i:
            w = whoosh(); b = max(a - len(w) // 2, 0); sfx[b:b + len(w)] += w[: n - b]
    pista = trabajo / "voz_sfx.wav"
    mezcla = np.clip(voz * 0.95 + sfx, -1, 1)
    import wave
    with wave.open(str(pista), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((mezcla * 32767).astype(np.int16).tobytes())
    musica = trabajo / "musica.wav"
    musica_ambiente(total + 0.1, musica)

    print("4/4 Ensamble")
    ass = trabajo / "subs.ass"
    subtitulos(palabras, None, ass, total)
    fuentes = (RAIZ / "assets/fonts").as_posix()
    ass_f = ass.as_posix().replace(":", r"\:")
    sh([FF, "-y", "-v", "error", "-i", str(mudo), "-i", str(pista), "-i", str(musica),
        "-filter_complex",
        f"[0:v]ass='{ass_f}':fontsdir='{fuentes}'[v];"
        "[2:a]volume=0.55[m];[1:a][m]amix=inputs=2:normalize=0:duration=first,"
        "loudnorm=I=-14:TP=-1.5:LRA=11[a]",
        "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-maxrate", "12M", "-bufsize", "24M",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart",
        "-t", f"{total:.3f}", str(salida_final)])
    print("Listo:", salida_final)
    return salida_final


if __name__ == "__main__":
    crear(sys.argv[1], rapido="--rapido" in sys.argv)
