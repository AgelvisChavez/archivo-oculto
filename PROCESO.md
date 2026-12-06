# Proceso diario del "cerebro" (formato 3D de ciencia y espacio)

> **Importante (dic. 2026):** el estilo de guion y de voz vigente está en `contenido/ESTILO.md`
> (narración de una sola toma, ~190 palabras por minuto, guion conversacional). Manda sobre lo de abajo.

Este archivo son las instrucciones que sigue Claude cada día (tarea programada) para crear los Reels.
Tema único de la cuenta: **ciencia y espacio** contado a partir de lo que es **viral ESTA semana**,
en español latino, con **animación 3D hecha en Blender** (nada de imágenes IA).
El formato anterior (misterios con imágenes IA, `modulos/motion.py`) queda solo como archivo.

## Preparación
```bash
pip install -q -r requirements.txt          # incluye bpy (Blender como módulo de Python)
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt   # solo en servidores de Claude
git fetch origin cola-videos || true
```
Lee `datos/metricas.json` (si existe) y `datos/estado.json`, y la lista de guiones ya hechos
en `contenido/guiones/` para **no repetir temas**.

## Módulo 1 – Buscador de lo viral
1. Busca en la web lo que MÁS se está comentando en los últimos 7 días sobre ciencia, espacio,
   tecnología espacial, astronomía, planeta Tierra, cuerpo humano y descubrimientos:
   noticias de NASA/ESA/SpaceX, "trending" de TikTok/Instagram/X/YouTube, Google Trends (México, EE. UU.
   latino, Colombia, Argentina), y eventos de los próximos días (eclipses, lluvias de meteoros,
   superlunas, lanzamientos, asteroides que pasan cerca).
2. Prioriza: (a) noticia real con gancho enorme y de esta semana, (b) evento que la gente va a buscar
   en los próximos días, (c) "¿qué pasaría si…?" ligado a algo que está sonando.
   Descarta: rumores sin fuente, noticias de más de 3 semanas, temas que ya hicimos.
3. Si hay métricas, prioriza lo que tuvo más vistas, compartidos y retención.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatas: título, por qué es viral AHORA
   (con el link que lo demuestra), qué tomas 3D usaría, y nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (NASA, ESA, universidades, revistas científicas, prensa seria).
  Guárdalas en el campo `fuentes` del guion. Sin 2 fuentes, se descarta.
- Cada número del guion y de los textos 3D tiene que estar en esas fuentes.
- Si algo es hipótesis o no está confirmado, el guion lo dice ("los científicos creen…").

## Módulo 3 – Guionista
Crea `contenido/guiones/AAAA-MM-DD-slug.json` igual que el ejemplo
`contenido/guiones/2026-12-02-voyager-dia-luz.json` (`"formato": "3d"`). Reglas:
- 35 a 55 segundos de voz (≈ 95-140 palabras), 8 a 11 escenas, una frase por escena.
- **Gancho brutal** en la primera frase: el dato más loco, que se entienda en 2 segundos.
  Nada de "Hoy te voy a contar…".
- **Bucle abierto** en las primeras 3 escenas ("pero lo más loco es lo que pasa después…").
- Frases cortas, ritmo rápido, un dato que sorprende cada 4-5 segundos, giro al final y cierre con
  una pregunta de dos bandos para que comenten.
- Números escritos como se dicen ("veinticuatro horas") para que la voz los lea bien.
- Título, descripción (con "🤖 Animación 3D y voz creadas con IA") y 5 a 10 hashtags.
- Nada de noticias falsas ni alarmismo ("la Tierra va a explotar"): impactante pero cierto.

### Toma 3D de cada escena (campo `toma`, OBLIGATORIO)
Las tomas están en `modulos/escenas3d.py`. Alterna tipos; no repitas el mismo dos escenas seguidas.
- `planeta`: `cuerpo` tierra|marte|luna|jupiter|neptuno|sol, `acercar` true/false.
- `sonda`: nave espacial con antena. `luz` 0-1 (baja = "se está apagando").
- `viaje_luz`: destello que viaja entre la Tierra (abajo) y una nave (arriba). `sentido` ida|vuelta,
  `etiqueta` texto 3D naranja corto ("24 HORAS").
- `escala`: `objetos` apilados de abajo a arriba (sol, tierra, marte, luna, jupiter, neptuno, sonda) y
  `etiquetas`; la cámara se aleja y revela la distancia.
- `texto`: número o frase corta en 3D metálico (`texto`, máx. ~10 caracteres) y `sub` en naranja.
  Úsalo en la escena 1 o 2 con el dato del gancho.
- `disco`: disco dorado girando (mensajes, señales, grabaciones).
- `asteroide`: roca que pasa junto a un planeta, o choca con `impacto: true`.
- `agujero`: agujero negro con disco de acreción.
- `estrellas`: campo de estrellas con nebulosa (cierre / pregunta final).
- `resaltar`: 1-3 palabras de la frase que salen en naranja en los subtítulos.
Si un tema necesita un objeto que no existe (cohete, satélite, volcán…), agrégalo como toma nueva en
`modulos/escenas3d.py`, pruébalo con un fotograma y documenta sus campos aquí.

## Módulo 4 – Crear el video
```bash
python -m modulos.espacio3d contenido/guiones/<id>.json --rapido   # borrador rápido (~5 min) para revisar ritmo
python -m modulos.espacio3d contenido/guiones/<id>.json            # final (~25-30 min en la nube)
```
Revisa 4-5 fotogramas (ffmpeg) del final: que cada toma se vea, que nada quede cortado y que los
subtítulos no tapen lo importante. Las escenas ya renderizadas se reutilizan si no cambian.

## Entregar a la cola de aprobación
1. En `main`: commit de los guiones e ideas (los videos NO van en main).
2. Copia `<id>.mp4` y el guion `<id>.json` a la rama `cola-videos` y haz push:
```bash
git worktree add /tmp/cola origin/cola-videos 2>/dev/null || git worktree add --orphan -b cola-videos /tmp/cola
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
GitHub Actions los enviará solos a Telegram para que el dueño los apruebe con un clic.
