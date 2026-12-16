# Proceso diario del "cerebro" (formato CIENCIA Y DATOS CURIOSOS)

> Vigente desde el 14 dic. 2026. El dueño eligió un solo tema por 2 semanas: **ciencia y datos curiosos**.
> Los formatos de dinero, robos y misterios quedan SOLO como archivo: no se usan para videos nuevos.
> El estilo de voz y guion está también en `contenido/ESTILO.md`.

Este archivo son las instrucciones que sigue Claude cada día para crear los Reels.
Por qué este tema: con él la cuenta tuvo su mejor alcance (5-7 dic.: 111-133 cuentas por video y
20-26 s de reproducción promedio). Desde que cambiamos de tema cada pocos días, cada video llega a
9-24 cuentas y la gente se va a los 3-11 s.
Modelos de referencia: `contenido/guiones/2026-12-07-pulpo-tres-corazones.json`,
`2026-12-09-miel-no-caduca.json`, `2026-12-08-tardigrados-espacio.json`, `2026-12-12-gorilas-escalera.json`.

## Preparación
```bash
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt        # solo en servidores de Claude
bash herramientas/instalar_voz.sh                     # .voz-env, .kokoro-env, .img-env (tarda unos minutos la 1.ª vez)
(cd reel && npm ci --silent)                          # Remotion
git fetch origin cola-videos
```
Lee `datos/metricas.json` (si existe), `datos/estado.json` y la lista de `contenido/guiones/` para
**no repetir datos**.

## Módulo 1 – Elegir el dato
1. Un dato real de ciencia, naturaleza, cuerpo humano o espacio que haga decir "¿en serio?":
   animales con cuerpos raros, récords de la naturaleza, cosas del cuerpo que nadie sabe, comida que
   no se pudre, experimentos famosos. Lista de arranque: el corazón de la ballena azul, los dientes
   del caracol, los ojos de la gamba mantis, la medusa que no muere, el plátano radiactivo, por qué
   los flamencos son rosados, el oro que llueve de estrellas que chocan, el pez que camina.
2. Tiene que caber en **una sola idea fuerte** con una cifra o una imagen clara.
3. Si hay métricas, prioriza el tipo de dato que tuvo más alcance, compartidos y retención.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatos: título, gancho, por qué engancha, nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (revistas científicas, universidades, museos, NASA, National
  Geographic, enciclopedias). Sin 2 fuentes, se descarta.
- Cada número del guion tiene que estar en las fuentes. Lo dudoso o "según algunos" no entra.
- `fuentes` en el guion es una lista de objetos `{"nombre": "nasa.gov", "url": "https://..."}`
  (si son textos sueltos, el publicador falla).
- Nada de consejos médicos ni de salud.

## Módulo 3 – Guionista
Crea `contenido/guiones/AAAA-MM-DD-<slug>.json` copiando la estructura de los modelos. Reglas:
- **Gancho = el dato más raro en la primera frase (máx. 12 palabras)**, con exclamación, como en
  "¡El pulpo tiene tres corazones! Sí, tres." Nada de "Hoy te voy a contar".
- **Los 2 primeros segundos deciden todo** (el video de Apple: la gente se fue a los 3,4 s de promedio).
  Pon `"gancho_pantalla"` en el guion: el dato en máx. 7 palabras, con la cifra o la palabra clave
  entre asteriscos, ej. `"El pulpo tiene *3 corazones*"`. Sale grande desde el primer cuadro hasta
  los 2,5 s. La primera escena es la foto más fuerte del video (nunca un logo ni una pantalla de
  título), y la voz empieza en el segundo 0 con el dato, sin silencio ni introducción.
- **25 a 35 segundos de voz (≈ 90-110 palabras), 6 a 8 escenas.** La primera imagen cambia antes de
  los 3 segundos. Un "pero lo más loco…" a mitad del video para el segundo giro.
- Háblale a la persona ("¿Y sabes por qué…?", "Imagina…"), frases cortas, pausas con "…".
- Cierre con escena `cta` de 2-3 opciones con emoji (máx. 10 palabras en la pregunta), sin pedir
  comentarios ni "parte 2".
- Números escritos como se dicen ("ciento cuarenta") para que la voz los lea bien.
- Campos fijos del guion (como el del pulpo):
  `"formato": "reel"`, `"paleta": "cobalto"`, `"etiqueta": "CIENCIA · DATO VERIFICADO"`,
  `"categoria": "ciencia y datos curiosos"`, `"motor_voz": "gemini"`, `"voz": "Puck"`, `"tempo": 1.15`,
  `"pausa": 0.25`, `titulo` con 1-2 emojis, `descripcion` (resumen, fuentes y
  "🤖 Animación y voz creadas con IA."), 5 hashtags (#ciencia, #datoscuriosos, #sabiasque y 2 del
  tema), `fuentes`, `gancho_pantalla` y `publicar_desde` (ver abajo).
- **Voz:** Gemini (gratis con `GEMINI_API_KEY` en el `.env`, hasta 10 videos al día). Suena más natural
  y con emoción que Kokoro. Si no hay clave o se acabó el cupo del día, `modulos.reel` usa Kokoro solo.

### Escenas (campo `tipo`)
Usa los tipos de los modelos: `clip` (video real que se mueve, a pantalla completa; ver abajo),
`foto`, `numero` (una cifra grande con
`numero`, `etiqueta`, `subtitulo`), `icono` (emoji grande, `titulo`, `chips`), `titulo` (`pre`,
`titulo`, `sub`) para el giro, y `cta` al final. Cada escena: `texto` (lo que dice la voz) y
`resaltar` (2-4 palabras que salen en color). Títulos con `*asteriscos*` para la palabra en color.
Al menos 2 escenas con foto real del animal o la cosa.
**Movimiento real (lo que hacen las cuentas grandes):** la primera escena es un `clip` siempre que haya
uno bueno, y en total 3 de cada 6-8 escenas son `clip`. Se bajan gratis de Pixabay (uso comercial
permitido) con `PIXABAY_API_KEY` en el `.env`:
`python -m modulos.clips_libres "mantis shrimp" mantis-1` → `reel/public/clips/mantis-1.mp4`.
En la escena: `{"tipo": "clip", "clip": "clips/mantis-1.mp4", "titulo": "...", "desde": 2,
"credito": "Video: <autor> · Pixabay"}` (el crédito sale en `reel/public/clips/creditos.json`).
Mira el clip antes de usarlo: que muestre de verdad el animal o la cosa del dato (si no, usa una foto).
**Cierre para compartir:** la escena `cta` pregunta algo para mandárselo a un amigo
("¿A quién le mandarías esto?") y la última frase empalma con la primera para que el video se repita.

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
1. Duración 25-35 s (`ffprobe`).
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
