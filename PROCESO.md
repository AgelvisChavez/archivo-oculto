# Proceso diario del "cerebro" (formato HISTORIA REAL QUE EXPLICA ALGO)

> Vigente desde el 14 dic. 2026. El dueño eligió un solo tema por 2 semanas: **ciencia y datos curiosos**.
> Los formatos de dinero, robos y misterios quedan SOLO como archivo: no se usan para videos nuevos.
> **Desde el 22 dic. 2026, por pedido del dueño: cada video CUENTA UNA HISTORIA real que explica algo
> interesante de ciencia o naturaleza** (no una lista de datos).
> Modelo a copiar: `contenido/guiones/2026-12-25-lago-nyos.json`. Si algo de `contenido/ESTILO.md` choca con esto, manda este archivo.

Este archivo son las instrucciones que sigue Claude cada día para crear los Reels.
Por qué: en las métricas, las historias llegaron a más cuentas y se vieron más tiempo que los datos sueltos.

## Preparación
```bash
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt        # solo en servidores de Claude
bash herramientas/instalar_voz.sh                     # .voz-env, .kokoro-env, .img-env (tarda unos minutos la 1.ª vez)
(cd reel && npm ci --silent)                          # Remotion
pip install edge-tts==7.3.1                             # voz (si falta)
git fetch origin cola-videos
```
Lee `datos/metricas.json` (si existe), `datos/estado.json` y la lista de `contenido/guiones/` para
**no repetir datos**.

## Módulo 1 – Elegir la historia
1. UNA historia real con un misterio o problema al principio y una explicación de ciencia al final
   (ej.: el lago que mató a un pueblo mientras dormía). Sin inventar nada, sin nombrar personas, sin escenas gráficas.
2. Tiene que dar ganas de contarla a un amigo y tener fotos libres para ilustrarla.
3. Si hay métricas, prioriza lo que tuvo más alcance y retención. No repitas temas.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatas: título, gancho, por qué engancha, nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (revistas científicas, universidades, museos, NASA, National
  Geographic, enciclopedias). Sin 2 fuentes, se descarta.
- Cada número del guion tiene que estar en las fuentes. Lo dudoso o "según algunos" no entra.
- `fuentes` en el guion es una lista de objetos `{"nombre": "nasa.gov", "url": "https://..."}`
  (si son textos sueltos, el publicador falla).
- Nada de consejos médicos ni de salud.

## Módulo 3 – Guionista
Crea `contenido/guiones/AAAA-MM-DD-<slug>.json` copiando la estructura del modelo. Orden de la historia:
1. **Gancho** (máx. 15 palabras): el momento más fuerte. La voz empieza en el segundo 0.
2. **Contexto**: dónde y cuándo, en 1-2 frases.
3. **Tensión**: cada frase abre una pregunta ("pero…", "entonces… ¿qué pasó?").
4. **Giro y explicación**: por qué pasó, con una comparación sencilla (como un refresco cerrado).
5. **Cierre**: una pregunta que invite a comentar.

- **45 a 60 segundos de voz (≈ 120-160 palabras), 14 a 18 escenas cortas (una imagen nueva cada 3-4 s).** Frases cortas, como contando un secreto.
- Números escritos como se dicen.
- Campos fijos: `"formato": "reel"`, `"paleta": "ambar"`, `"etiqueta": "HISTORIA REAL · DATO VERIFICADO"`,
  `"categoria": "ciencia y datos curiosos"`, `"motor_voz": "gemini"`, `"voz": "Aoede"` (necesita `GEMINI_API_KEY`), `"estilo": "historia"`, `"musica": "suspenso"`, `"vol_musica": 0.12`,
  `"tempo": 1.18`, `estilo_voz` (copiar del modelo), `"solo_voz": true`, `titulo` con 1-2 emojis, `descripcion`
  (resumen, fuentes, créditos y "🤖 Animación y voz creadas con IA."), 5 hashtags, `fuentes`, `publicar_desde`.

### Escenas (campo `tipo`)
Casi todas `cine` (foto a pantalla completa: `foto`, `titulo`, `sticker`, `credito`; con `"contener": true`
y `"altoFoto": 1150` si la foto es horizontal). La primera lleva el gancho en `titulo` (esta escena no usa
`gancho_pantalla`). Sin tarjetas de texto ni `cta`: la gran pregunta y el cierre van como `titulo` sobre foto. Cada escena: `texto` (lo que dice
la voz) y `resaltar` (2-4 palabras en color). `*asteriscos*` para la palabra en color.
Fotos reales del lugar o la cosa; las de apoyo van marcadas como "Foto ilustrativa".

### Imágenes
1. **Generador local (preferido, gratis e ilimitado):** escribe un `pedidos.json` así:
   `[{"archivo": "ciencia-x-1.jpg", "prompt": "<escena en inglés>, nature documentary photo, sharp detail", "semilla": 1}]`
   y ejecuta
   `.img-env/bin/python -m modulos.imagenes_ia pedidos.json reel/public/fotos` (~1 min por imagen).
   Prompts en inglés, de animales, naturaleza, laboratorio o espacio. **Sin personas por defecto** (no pongas `"personas": true`). El filtro de seguridad está
   activo: si una imagen se descarta, cambia el prompt o la semilla.
2. **Fotos reales con licencia libre** (Openverse/Wikimedia) para el animal o la cosa real (preferido para animales); descárgalas
   por `https://images.weserv.nl/?url=` y apunta autor y licencia.
3. Registra cada imagen en `reel/public/fotos/creditos.json` y pon en la escena
   `"credito": "Imagen ilustrativa creada con IA"` o el crédito de la foto.
4. **Mira cada imagen** antes de usarla (hoja de contactos con PIL). Bórrala y rehazla si sale una
   persona, una cara, texto deformado, algo sexual o algo que no tiene que ver.

## Módulo 4 – Crear el video
```bash
python -m modulos.reel contenido/guiones/<id>.json      # voz + música + render, ~3-5 min
```
Comprobaciones OBLIGATORIAS antes de entregarlo:
1. Duración 45-62 s (`ffprobe`).
2. **Que la voz se entienda en el video final**: extrae el audio a 16 kHz y transcríbelo con
   `.voz-env/bin/python -m modulos.tiempos audio16.wav salida.json`; deben salir ≥ 90 % de las
   palabras del guion. Si no, NO lo entregues (hubo un error de audio que hacía sonar la voz como
   "un monstruo").
3. Volumen integrado cerca de −14 LUFS (`ffmpeg -af ebur128`).
4. Revisa 5-6 fotogramas (gancho a los 0,5 s, 2 imágenes, el giro, cierre): que el texto no tape lo
   importante y que todo se vea nítido.

## Entregar a la cola (se publica sola)
La configuración tiene `aprobacion_manual: false`: lo que entra a `cola-videos` se publica solo
en Instagram y Facebook en los turnos 07:00 / 12:30 / 19:30 (hora de Texas), máx. 3 por día.
1. Pon en el guion `"publicar_desde": "AAAA-MM-DD"` = el primer día sin video programado
   (mira los `publicar_desde` de la cola), para que salga **un video por día**.
2. En `main`: commit de guiones, ideas, fotos y créditos (los .mp4 NO van en main).
   `git pull --rebase` antes de hacer push.
3. Copia `<id>.mp4` y `<id>.json` a la rama `cola-videos`:
```bash
git worktree add /tmp/cola origin/cola-videos
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
4. Nunca pongas en la cola videos de otros temas (dinero, robos, misterios) mientras dure este tema.
