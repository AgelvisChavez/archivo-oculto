"""Reel estilo editorial (motion graphics 2D con Remotion).

Genera la voz con tiempos por palabra. Con "motor_voz": "kokoro", "gemini" o "edge" todo el guion se narra de
una sola toma y se corta en escenas; si no, se genera escena por escena (edge-tts o voz clonada). Mide la duración,
arma el audio completo (voz + música de fondo + whooshes en los cortes) y renderiza el video con
el proyecto Remotion de la carpeta reel/.

Uso:  python -m modulos.reel contenido/guiones/<id>.json
"""
import asyncio, difflib, json, os, re, unicodedata, shutil, ssl, subprocess, sys, time, wave
from pathlib import Path

import edge_tts
import edge_tts.communicate as _etc
import numpy as np

from modulos.motion import norm

if os.environ.get("SSL_CERT_FILE") and Path(os.environ["SSL_CERT_FILE"]).exists():
    _etc._SSL_CTX = ssl.create_default_context(cafile=os.environ["SSL_CERT_FILE"])

RAIZ = Path(__file__).resolve().parent.parent
REEL = RAIZ / "reel"
SR = 44100
FPS = 30
PAUSA = 0.4         # silencio entre escenas (respiro para el espectador)
COLA_FINAL = 1.8    # el cierre se queda un poco más en pantalla
FF = shutil.which("ffmpeg") or "ffmpeg"


async def _voz(texto, voz, vel, mp3):
    com = edge_tts.Communicate(texto, voz, rate=vel, boundary="WordBoundary")
    pal = []
    with open(mp3, "wb") as f:
        async for c in com.stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"] == "WordBoundary":
                pal.append({"t": c["offset"] / 1e7, "d": c["duration"] / 1e7, "w": c["text"]})
    return pal


def _pcm(ruta):
    pcm = subprocess.run([FF, "-v", "error", "-i", str(ruta), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


def _recortar(pal, pcm):
    """Quita el silencio del principio y del final y corrige los tiempos de las palabras."""
    son = np.flatnonzero(np.abs(pcm) > 0.03 * np.abs(pcm).max())
    ini = max(0, int(son[0]) - int(0.02 * SR)) if len(son) else 0
    fin = min(len(pcm), int(son[-1]) + int(0.08 * SR)) if len(son) else len(pcm)
    pal = [{**p, "t": max(0.0, p["t"] - ini / SR)} for p in pal]
    return pal, pcm[ini:fin]


def voz(texto, nombre, vel, mp3):
    for i in range(4):
        try:
            pal = asyncio.run(_voz(texto, nombre, vel, mp3))
            return _recortar(pal, _pcm(mp3))
        except Exception as e:
            print("  reintento voz:", e); time.sleep(3)
    raise RuntimeError("No se pudo generar la voz")


def _python_env(nombre):
    for c in (RAIZ / f".{nombre}/bin/python", RAIZ.parent / f"{nombre}/bin/python", RAIZ / f".{nombre}/Scripts/python.exe"):
        if Path(c).exists():
            return str(c)
    raise RuntimeError(f"Falta el entorno {nombre} (ver herramientas/instalar_voz.sh)")


def _python_voz():
    return os.environ.get("VOZ_PY") or _python_env("voz-env")


def _filtrar(pcm, filtro):
    r = subprocess.run([FF, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", filtro,
                        "-f", "f32le", "-"], input=pcm.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, dtype=np.float32).copy()


def acelerar(pal, pcm, tempo):
    """Acelera la voz (ffmpeg atempo, conserva el tono) y escala los tiempos de las palabras."""
    if abs(tempo - 1) < 1e-3:
        return pal, pcm
    r = subprocess.run([FF, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"atempo={tempo}", "-f", "f32le", "-"], input=pcm.astype(np.float32).tobytes(),
                       capture_output=True, check=True).stdout
    pal = [{**p, "t": p["t"] / tempo, "d": p["d"] / tempo} for p in pal]
    return pal, np.frombuffer(r, dtype=np.float32).copy()


def _norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def alinear_guion(texto, pal):
    """Subtítulos con las palabras exactas del guion y los tiempos medidos por Whisper.
    Whisper a veces escribe números como cifras ("1" ".040") o oye mal ("Alcael"): donde no
    coincide, se reparte el tramo de tiempo de esas palabras entre las del guion."""
    guion = texto.split()
    if not pal:
        return pal
    a, b = [_norm(w) for w in guion], [_norm(p["w"]) for p in pal]
    out = [None] * len(guion)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                out[i1 + k] = {**pal[j1 + k], "w": guion[i1 + k]}
        elif op == "replace":
            t0, t1 = pal[j1]["t"], pal[j2 - 1]["t"] + pal[j2 - 1]["d"]
            pesos = [max(1, len(a[i])) for i in range(i1, i2)]
            t = t0
            for k, i in enumerate(range(i1, i2)):
                d = (t1 - t0) * pesos[k] / sum(pesos)
                out[i] = {"t": t, "d": d, "w": guion[i]}
                t += d
    # palabras del guion que Whisper no oyó: duración cero pegadas a la anterior
    for i in range(len(out)):
        if out[i] is None:
            prev = out[i - 1] if i else pal[0]
            fin = prev["t"] + prev["d"] if i else prev["t"]
            out[i] = {"t": fin, "d": 0.0, "w": guion[i]}
    return out


def narracion_continua(g, trabajo):
    """Todo el guion leído de una sola vez (entonación natural, sin cortes entre escenas).
    Devuelve (palabras con tiempos y la ortografía del guion, audio)."""
    motor = g.get("motor_voz", "edge")
    texto = " ".join(e["texto"] for e in g["escenas"])
    conf = {"motor": motor, "texto": texto, "voz": g.get("voz"), "velocidad": g.get("velocidad"),
            "modelo": g.get("modelo_voz"), "estilo": g.get("estilo_voz")}
    if g.get("voz_referencia"):
        conf["referencia"] = g["voz_referencia"]
    ruta_conf, audio = trabajo / "toma.json", trabajo / ("toma.wav" if motor in ("gemini", "kokoro", "qwen") else "toma.mp3")
    ruta_pal = Path(str(audio) + ".json")
    nuevo = json.dumps(conf, ensure_ascii=False)
    if ruta_conf.exists() and ruta_conf.read_text(encoding="utf-8") == nuevo and ruta_pal.exists():
        print("   (voz ya generada, se reutiliza)")
    else:
        if motor == "gemini":
            from modulos import voz_gemini
            extra = {k: v for k, v in (("voz", g.get("voz")), ("modelo", g.get("modelo_voz")), ("estilo", g.get("estilo_voz"))) if v}
            # toma ya generada (p. ej. en una sesión que sí tenía la clave): se usa si es del mismo texto y voz
            hecha = RAIZ / "contenido/voz/tomas" / f"{g['id']}.wav"
            meta = hecha.with_suffix(".json")
            if hecha.exists() and meta.exists() and json.loads(meta.read_text(encoding="utf-8")) == {"texto": texto, "voz": g.get("voz")}:
                print("   (se usa la voz ya guardada en contenido/voz/tomas)")
                shutil.copy(hecha, audio)
            else:
                voz_gemini.narrar(texto, audio, **extra)
            subprocess.run([_python_voz(), "-m", "modulos.tiempos", str(audio), str(ruta_pal)], cwd=RAIZ, check=True)
        elif motor == "qwen":
            (trabajo / "toma.txt").write_text(texto, encoding="utf-8")
            extra = []
            if g.get("voz_referencia"):
                extra = [str(RAIZ / g["voz_referencia"])]
            elif g.get("estilo_voz"):
                (trabajo / "estilo.txt").write_text(g["estilo_voz"], encoding="utf-8"); extra = [str(trabajo / "estilo.txt")]
            esperadas = len(texto.split())
            for intento in range(4):  # el modelo a veces se salta una frase: se comprueba con la transcripción
                subprocess.run([os.environ.get("QWEN_PY") or _python_env("qwen-env"), "-m", "modulos.voz_qwen",
                                str(trabajo / "toma.txt"), str(audio), *extra], cwd=RAIZ, check=True)
                subprocess.run([_python_voz(), "-m", "modulos.tiempos", str(audio), str(ruta_pal)], cwd=RAIZ, check=True)
                oidas = len(json.loads(ruta_pal.read_text(encoding="utf-8")))
                print(f"   voz qwen intento {intento + 1}: {oidas}/{esperadas} palabras")
                if oidas >= esperadas * 0.95:
                    break
        elif motor == "kokoro":
            (trabajo / "toma.txt").write_text(texto, encoding="utf-8")
            subprocess.run([os.environ.get("KOKORO_PY") or _python_env("kokoro-env"), "-m", "modulos.voz_kokoro",
                            str(trabajo / "toma.txt"), str(audio), g.get("voz") or "em_santa", str(g.get("velocidad") or 1.0)],
                           cwd=RAIZ, check=True)
            subprocess.run([_python_voz(), "-m", "modulos.tiempos", str(audio), str(ruta_pal)], cwd=RAIZ, check=True)
        else:
            for i in range(4):
                try:
                    pal = asyncio.run(_voz(texto, g.get("voz", "es-MX-JorgeNeural"), g.get("velocidad", "+12%"), audio))
                    break
                except Exception as e:
                    print("  reintento voz:", e); time.sleep(3)
            else:
                raise RuntimeError("No se pudo generar la voz")
            ruta_pal.write_text(json.dumps(pal, ensure_ascii=False), encoding="utf-8")
        ruta_conf.write_text(nuevo, encoding="utf-8")
    pal = alinear_guion(texto, json.loads(ruta_pal.read_text(encoding="utf-8")))
    return _recortar(pal, _pcm(audio))


def repartir(g, pal, pcm):
    """Corta la narración continua en escenas según dónde empieza la primera palabra de cada una."""
    cuentas = [len(e["texto"].split()) for e in g["escenas"]]
    ini_pal = np.cumsum([0] + cuentas)
    total_audio = len(pcm) / SR
    marcas = [0]
    for i in range(1, len(cuentas)):
        marcas.append(max(marcas[-1] + 1, round((pal[ini_pal[i]]["t"] - 0.06) * FPS)))
    marcas.append(round((total_audio + COLA_FINAL) * FPS))
    res = []
    for i in range(len(cuentas)):
        a, b = marcas[i] / FPS, marcas[i + 1] / FPS
        palabras = [{**p, "t": round(p["t"] - a, 4)} for p in pal[ini_pal[i]:ini_pal[i + 1]]]
        res.append((a, round(b - a, 4), palabras))
    return res


def voces_clonadas(g, trabajo):
    """Genera todas las frases de una vez con la voz clonada (el modelo se carga una sola vez)."""
    cfg = g["voz_clon"]
    frases = [{"texto": e["texto"], "salida": str(trabajo / f"voz_{i:02d}.wav")} for i, e in enumerate(g["escenas"])]
    tareas = {"referencia": str(RAIZ / cfg["referencia"]), "exageracion": cfg.get("exageracion", 0.7),
              "cfg": cfg.get("cfg", 0.35), "temperatura": cfg.get("temperatura", 0.8), "frases": frases}
    ruta = trabajo / "tareas_voz.json"
    nuevo = json.dumps(tareas, ensure_ascii=False)
    hecho = ruta.exists() and ruta.read_text(encoding="utf-8") == nuevo and all(
        Path(fr["salida"] + ".json").exists() for fr in frases)
    if hecho:
        print("   (voz ya generada, se reutiliza)")
    else:
        ruta.write_text(nuevo, encoding="utf-8")
        subprocess.run([_python_voz(), "-m", "modulos.voz_clon", str(ruta)], cwd=RAIZ, check=True)
    audios = [fr["salida"] for fr in frases]
    if g.get("limpiar_voz"):
        # quita el ruido de fondo de cada frase con IA y luego deja silencio real en las pausas
        limpias = [a.replace(".wav", "_limpia.wav") for a in audios]
        pares = [x for a, b in zip(audios, limpias) if not (hecho and Path(b).exists()) for x in (a, b)]
        if pares:
            subprocess.run([_python_env("enh-env"), "-m", "modulos.limpiar_voz", *pares], cwd=RAIZ, check=True)
        audios = limpias
    res = []
    for fr, a in zip(frases, audios):
        pal = alinear_guion(fr["texto"], json.loads(Path(fr["salida"] + ".json").read_text(encoding="utf-8")))
        pcm = _pcm(a)
        if g.get("limpiar_voz"):
            pcm = _filtrar(pcm, "highpass=f=80,agate=threshold=0.02:ratio=4:attack=5:release=120")
        res.append(_recortar(pal, pcm))
    return res


# ---------------- música y efectos (sintetizados aquí: sin derechos de nadie) ----------------
def musica(dur, bpm=104, semilla=1):
    n = int(dur * SR); t = np.arange(n) / SR
    beat = 60 / bpm
    m = np.zeros(n, np.float32)
    rng = np.random.default_rng(semilla)
    # bombo suave en cada tiempo
    kl = int(0.18 * SR); kt = np.arange(kl) / SR
    kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 14)
    # hi-hat corto en contratiempos
    hl = int(0.04 * SR)
    hat = rng.standard_normal(hl) * np.exp(-np.arange(hl) / SR * 120)
    hat = np.diff(hat, prepend=0)
    k = 0
    while k * beat < dur:
        a = int(k * beat * SR)
        m[a:a + kl] += (kick[: n - a] * 0.55).astype(np.float32)
        b = int((k + 0.5) * beat * SR)
        if b < n:
            m[b:b + hl] += (hat[: n - b] * 0.12).astype(np.float32)
        k += 1
    # pad de acordes (Am - F - C - G), cambia cada 4 tiempos
    acordes = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 196, 261.6], [196, 246.9, 293.7]]
    comp = 4 * beat
    for i in range(int(dur / comp) + 1):
        a, b = int(i * comp * SR), min(n, int((i + 1) * comp * SR))
        if a >= n:
            break
        tt = t[a:b] - t[a]
        env = np.minimum(1, tt / 0.3) * np.minimum(1, (comp - tt) / 0.3)
        s = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt) for f in acordes[i % 4])
        m[a:b] += (s * env * 0.035).astype(np.float32)
    fade = np.minimum(1, np.minimum(t / 0.5, (dur - t) / 1.5))
    return (m * fade).astype(np.float32)


def musica_suspenso(dur, golpes=(), semilla=3):
    """Fondo de tensión para historias de crimen: dron grave que respira, pulso tipo latido que se acelera
    hacia el final, cuerdas altas disonantes y un golpe grave (boom) en los segundos indicados en `golpes`."""
    n = int(dur * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(semilla)
    m = np.zeros(n, np.float32)
    # dron: La grave + quinta + semitono disonante, con trémolo lento
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t)
    dron = (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 82.4 * t) + 0.25 * np.sin(2 * np.pi * 116.5 * t)
            + 0.15 * np.sin(2 * np.pi * 110 * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)))
    m += (dron * lfo * 0.05).astype(np.float32)
    # aire / ruido filtrado muy bajo
    ruido = np.convolve(rng.standard_normal(n), np.ones(60) / 60, mode="same")
    m += (ruido * 0.01 * lfo).astype(np.float32)
    # cuerdas altas disonantes que entran a la mitad
    alto = (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 932.3 * t)) * np.clip((t - dur * 0.35) / 8, 0, 1)
    m += (alto * 0.006 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.5 * t))).astype(np.float32)
    # latido: doble golpe grave, de 62 a 92 pulsos por minuto
    ll = int(0.16 * SR); lt = np.arange(ll) / SR
    lat = (np.sin(2 * np.pi * (48 + 40 * np.exp(-lt * 25)) * lt) * np.exp(-lt * 18)).astype(np.float32)
    x = 0.8
    while x < dur - 1:
        bpm = 62 + 30 * (x / dur)
        for off, vol in ((0, 0.14), (0.22, 0.09)):
            a = int((x + off) * SR)
            if a < n:
                m[a:a + ll] += lat[: n - a] * vol
        x += 60 / bpm
    # golpes graves (boom + cola) en los giros
    bl = int(2.2 * SR); bt = np.arange(bl) / SR
    boom = (np.sin(2 * np.pi * (38 + 60 * np.exp(-bt * 8)) * bt) * np.exp(-bt * 2.2)
            + np.convolve(rng.standard_normal(bl), np.ones(200) / 200, mode="same") * np.exp(-bt * 4) * 0.6)
    for s in golpes:
        a = int(s * SR)
        if 0 <= a < n:
            m[a:a + bl] += (boom[: n - a] * 0.3).astype(np.float32)
    fade = np.minimum(1, np.minimum(t / 1.0, (dur - t) / 2.0))
    return (m * fade).astype(np.float32)


def bajo_la_voz(fondo, voz, cuanto=0.55):
    """Baja el fondo cuando hay voz (ducking) para que la narración siempre se entienda."""
    v = np.abs(voz[: len(fondo)])
    env = np.convolve(v, np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
    env = np.clip(env / (env.max() + 1e-9) * 4, 0, 1)
    if len(env) < len(fondo):
        env = np.pad(env, (0, len(fondo) - len(env)))
    return fondo * (1 - cuanto * env)


def whoosh(dur=0.32, semilla=2):
    n = int(dur * SR)
    r = np.random.default_rng(semilla).standard_normal(n)
    r = np.convolve(r, np.ones(25) / 25, mode="same")
    env = np.sin(np.linspace(0, np.pi, n)) ** 3
    return (r * env * 0.55).astype(np.float32)


def guardar_wav(ruta, x):
    x = np.clip(x, -1, 1)
    with wave.open(str(ruta), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x * 32767).astype(np.int16).tobytes())


def musica_calma(dur):
    """Colchón suave de acordes lentos (ciencia / espacio)."""
    t = np.arange(int(dur * SR) + 1) / SR
    m = np.zeros(len(t), np.float32)
    acordes = [(110.0, 164.8, 220.0, 329.6), (87.3, 130.8, 220.0, 261.6), (98.0, 146.8, 196.0, 293.7)]
    largo = 8.0
    for k in range(int(dur // largo) + 1):
        d = t - k * largo
        env = np.clip(np.minimum(d / 2.5, (largo + 2.0 - d) / 2.5), 0, 1)
        for f in acordes[k % len(acordes)]:
            m += (np.sin(2 * np.pi * f * t) * env * (0.5 + 0.2 * np.sin(2 * np.pi * 0.11 * t + f))).astype(np.float32)
    return m * 0.1


def crear(ruta_guion):
    g = json.loads(Path(ruta_guion).read_text(encoding="utf-8"))
    vid = g["id"]
    trabajo = RAIZ / "contenido/trabajo" / vid; trabajo.mkdir(parents=True, exist_ok=True)
    pub = REEL / "public" / vid; pub.mkdir(parents=True, exist_ok=True)
    nombre_voz, vel = g.get("voz", "es-MX-JorgeNeural"), g.get("velocidad", "+12%")

    print("1/3 Voz")
    escenas, tramos = [], []  # tramos = [(segundo de inicio, audio)]

    def preparar(e, pal):
        claves = {norm(w) for w in e.get("resaltar", [])}
        for p in pal:
            p["clave"] = norm(p["w"]) in claves
        return {k: v for k, v in e.items() if k not in ("texto", "resaltar")}

    if g.get("motor_voz") in ("gemini", "edge", "kokoro", "qwen"):
        # una sola toma para todo el guion
        pal, pcm = narracion_continua(g, trabajo)
        pal, pcm = acelerar(pal, pcm, g.get("tempo", 1.0))
        for e, (ini, dur, pal_e) in zip(g["escenas"], repartir(g, pal, pcm)):
            escenas.append({**preparar(e, pal_e), "inicio": round(ini, 4), "dur": dur, "palabras": pal_e})
        tramos.append((0.0, pcm))
        total = round(sum(e["dur"] for e in escenas), 4)
    else:
        t = 0.0
        clon = voces_clonadas(g, trabajo) if g.get("voz_clon") else None
        for i, e in enumerate(g["escenas"]):
            pal, pcm = clon[i] if clon else voz(e["texto"], nombre_voz, vel, trabajo / f"voz_{i:02d}.mp3")
            pal, pcm = acelerar(pal, pcm, g.get("tempo", 1.0))
            cola = COLA_FINAL if i == len(g["escenas"]) - 1 else g.get("pausa", PAUSA)
            dur = round((len(pcm) / SR + cola) * FPS) / FPS
            escenas.append({**preparar(e, pal), "inicio": round(t, 4), "dur": dur, "palabras": pal})
            tramos.append((t, pcm)); t += dur
        total = round(t, 4)
    print(f"   {len(escenas)} escenas, {total:.1f} s")

    print("2/3 Audio")
    n = int((total + 0.2) * SR)
    pista = np.zeros(n, np.float32)
    for ini, pcm in tramos:
        a = int(ini * SR)
        pista[a:a + len(pcm)] += pcm[: n - a] * 0.95
    for i, e in enumerate(escenas):
        if i and not g.get("solo_voz"):
            a = int(e["inicio"] * SR)
            w = whoosh(semilla=i); b = max(0, a - len(w) // 2)
            pista[b:b + len(w)] += w[: n - b] * 0.5
    if g.get("musica") == "suspenso":
        golpes = [e["inicio"] for e in escenas if e.get("golpe")]
        fondo = np.resize(musica_suspenso(n / SR + 0.1, golpes), n)
        rms = lambda x: float(np.sqrt(np.mean(x ** 2))) + 1e-9
        # la música queda siempre muy por debajo de la voz (~15 % de su volumen) y baja más cuando hay voz
        fondo *= g.get("vol_musica", 0.15) * rms(pista) / rms(fondo)
        pista += bajo_la_voz(fondo, pista, 0.6)
    elif g.get("musica") == "calma":
        fondo = musica_calma(n / SR)[:n]
        rms = lambda x: float(np.sqrt(np.mean(x ** 2))) + 1e-9
        fondo *= g.get("vol_musica", 0.14) * rms(pista) / rms(fondo)
        pista += bajo_la_voz(fondo, pista, 0.5)
    elif not g.get("solo_voz"):
        pista += musica(n / SR)[:n] * 0.6
    pista /= max(1.0, float(np.abs(pista).max()) / 0.95)
    if g.get("musica") == "suspenso" or g.get("solo_voz"):  # volumen de reel (~-14 LUFS, como los videos virales)
        pista = _filtrar(pista, f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample={SR}")[:n]
    guardar_wav(pub / "audio.wav", pista)

    props = {"id": vid, "etiqueta": g.get("etiqueta", "CIENCIA · DATO VERIFICADO"), "paleta": g.get("paleta", "cobalto"),
             "audio": f"{vid}/audio.wav", "total": total, "escenas": escenas,
             "gancho_pantalla": g.get("gancho_pantalla", ""), "estilo": g.get("estilo", ""),
             "historia": g.get("historia", "")}
    ruta_props = trabajo / "props.json"
    ruta_props.write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")

    print("3/3 Render (Remotion)")
    salida = RAIZ / "contenido/videos" / f"{vid}.mp4"; salida.parent.mkdir(parents=True, exist_ok=True)
    npx = "npx.cmd" if os.name == "nt" else "npx"
    comp = g.get("composicion", "Reel")
    extra = ["--gl=swangle"] if comp != "Reel" else []  # 3D: WebGL por software
    r = subprocess.run([npx, "remotion", "render", comp, str(salida), *extra, f"--props={ruta_props}",
                        "--codec=h264", "--crf=18", "--audio-bitrate=192k", "--timeout=120000", "--log=error"], cwd=REEL)
    if r.returncode != 0:
        raise RuntimeError("Falló el render de Remotion")
    print("Listo:", salida)
    return salida


if __name__ == "__main__":
    crear(sys.argv[1])
