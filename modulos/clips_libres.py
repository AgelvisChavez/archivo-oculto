"""Busca y descarga clips de video reales y gratis (Pixabay) para las escenas "clip".

Uso:  python -m modulos.clips_libres "mantis shrimp" mantis-1 [segundos_minimos]
Deja reel/public/clips/<nombre>.mp4 y apunta el crédito en reel/public/clips/creditos.json.

Necesita PIXABAY_API_KEY en el .env (gratis: crea una cuenta en pixabay.com y copia la clave de
pixabay.com/api/docs). Licencia de Pixabay: uso comercial gratis y sin atribución obligatoria;
igual se guarda el crédito y se pone en la descripción. Reglas de la API: máx. 100 consultas por
minuto, guardar los resultados 24 h y nada de descargas masivas: un clip por escena.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CARPETA = RAIZ / "reel" / "public" / "clips"
CACHE = RAIZ / "contenido" / "trabajo" / "pixabay-cache"


def _cargar_env():
    env = RAIZ / ".env"
    if env.exists():
        for linea in env.read_text(encoding="utf-8").splitlines():
            if "=" in linea and not linea.lstrip().startswith("#"):
                k, v = linea.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


def buscar(consulta, minimo=4.0):
    """Devuelve los resultados de Pixabay para la consulta (en inglés), con caché de 24 h."""
    import hashlib, time
    CACHE.mkdir(parents=True, exist_ok=True)
    ruta = CACHE / (hashlib.sha1(consulta.encode()).hexdigest() + ".json")
    if ruta.exists() and time.time() - ruta.stat().st_mtime < 24 * 3600:
        datos = json.loads(ruta.read_text(encoding="utf-8"))
    else:
        clave = os.environ.get("PIXABAY_API_KEY")
        if not clave:
            sys.exit("Falta PIXABAY_API_KEY en el .env (gratis en pixabay.com/api/docs)")
        q = urllib.parse.urlencode({"key": clave, "q": consulta, "safesearch": "true", "per_page": 20})
        with urllib.request.urlopen(f"https://pixabay.com/api/videos/?{q}", timeout=30) as r:
            datos = json.loads(r.read())
        ruta.write_text(json.dumps(datos), encoding="utf-8")
    return [h for h in datos.get("hits", []) if h.get("duration", 0) >= minimo]


def _mejor_archivo(hit):
    # el más grande que no pase de 1920 px de ancho (pesa menos y sobra para 1080x1920 recortado)
    opciones = [v for v in hit["videos"].values() if v.get("url") and v.get("width")]
    buenas = [v for v in opciones if v["width"] <= 1920] or opciones
    return max(buenas, key=lambda v: v["width"])


def descargar(consulta, nombre, minimo=4.0):
    hits = buscar(consulta, minimo)
    if not hits:
        sys.exit(f"Sin clips para '{consulta}'. Prueba otras palabras en inglés.")
    hit = max(hits, key=lambda h: (h.get("likes", 0) + h.get("downloads", 0) / 100))
    archivo = _mejor_archivo(hit)
    CARPETA.mkdir(parents=True, exist_ok=True)
    destino = CARPETA / f"{nombre}.mp4"
    urllib.request.urlretrieve(archivo["url"], destino)
    creditos_ruta = CARPETA / "creditos.json"
    creditos = json.loads(creditos_ruta.read_text(encoding="utf-8")) if creditos_ruta.exists() else {}
    creditos[destino.name] = {"credito": f"Video: {hit.get('user', 'Pixabay')} · Pixabay", "fuente": hit.get("pageURL", ""),
                              "licencia": "pixabay", "duracion": hit.get("duration"), "consulta": consulta}
    creditos_ruta.write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{destino.relative_to(RAIZ)}  {archivo['width']}x{archivo['height']}  {hit.get('duration')} s  {hit.get('pageURL')}")
    return destino


if __name__ == "__main__":
    _cargar_env()
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    descargar(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 4.0)
