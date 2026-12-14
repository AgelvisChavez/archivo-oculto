# Proceso diario del "cerebro" (formato DINERO Y MILLONARIOS)

> Vigente desde diciembre 2026. Los formatos anteriores (ciencia/espacio en 3D con Blender,
> misterios con `modulos/motion.py`) quedan SOLO como archivo: no se usan para videos nuevos.
> El estilo de voz y guion está también en `contenido/ESTILO.md`.

Este archivo son las instrucciones que sigue Claude cada día (tarea programada) para crear los Reels.
Tema de la cuenta (elegido por el dueño el 11 dic. 2026): **dinero y millonarios**: fortunas perdidas
por un error, decisiones de millones, errores de bancos, golpes de suerte y caídas enormes, contados
como si le hablaras al público, en español latino, con imágenes cinematográficas, voz Kokoro y música de suspenso.
Modelo de referencia: `contenido/ejemplos/disco-bitcoin-corto.json` (12 escenas cortas, ~35 s).
El ritmo corto viene de `contenido/ejemplos/amberes-corto.json`.
Los robos largos (Louvre, Securitas, Robo del siglo) **no** funcionaron: 5-6 me gusta cada uno, y la
gente dejaba los videos de 50-60 s a los 7-13 s.

## Preparación
```bash
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt        # solo en servidores de Claude
bash herramientas/instalar_voz.sh                     # .voz-env, .kokoro-env, .img-env (tarda unos minutos la 1.ª vez)
(cd reel && npm ci --silent)                          # Remotion
git fetch origin cola-videos
```
Lee `datos/metricas.json` (si existe), `datos/estado.json` y la lista de `contenido/guiones/` para
**no repetir casos**.

## Módulo 1 – Elegir el caso
1. Busca casos reales de: fortunas tiradas o perdidas por un descuido, ventas absurdas (vender una
   parte de una empresa gigante por casi nada), empresas que rechazaron un negocio de millones,
   errores de bancos, millonarios que lo perdieron todo en días, trueques o apuestas que salieron bien,
   precios ridículos de cosas famosas. Lista de arranque: disco duro con bitcoins en la basura,
   pizzas pagadas con bitcoins, el 10 % de Apple vendido por 800 dólares, Blockbuster y Netflix,
   20 mil millones perdidos en 2 días, el error de Citibank, el clip rojo, el logo de Nike, Kodak, Mansa Musa.
   Prioriza (a) lo que se está comentando esta semana (aniversarios, juicios, series/documentales
   nuevos, noticias), (b) casos clásicos con un giro que casi nadie conoce.
2. El caso tiene que tener **un giro de dinero enorme y fácil de entender**: una cifra que duela
   ("ocho mil bitcoins", "ochocientos dólares") y un "¿cómo pudo pasar?". El dueño pidió emoción:
   nada de clases de finanzas ni consejos de inversión.
3. Si hay métricas, prioriza el tipo de caso que tuvo más vistas, compartidos y retención.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatos: título, gancho, por qué engancha, nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (prensa seria, policía/justicia, enciclopedias). Sin 2 fuentes, se descarta.
- Cada número del guion tiene que estar en las fuentes. Lo que solo dice un medio se atribuye
  ("según la prensa inglesa…").
- `fuentes` en el guion es una lista de objetos `{"nombre": "bbc.com", "url": "https://..."}`
  (si son textos sueltos, el publicador falla).
- **No nombres a personas** (ni ladrones, ni víctimas, ni policías). Nada gráfico ni sangre,
  nada de difamación, nada que enseñe a cometer un delito paso a paso.

## Módulo 3 – Guionista
Crea `contenido/guiones/AAAA-MM-DD-dinero-<slug>.json` copiando la estructura de los modelos. Reglas:
- **Gancho = el final absurdo + la cifra, en la primera frase (máx. 15 palabras)**. La gente se queda
  para saber CÓMO pasó: "Tiró ocho mil bitcoins a la basura… y nunca los pudo recuperar.",
  "Era dueño del diez por ciento de Apple… y lo vendió por ochocientos dólares."
  PROHIBIDO repetir la fórmula "¿Te atreverías / Serías capaz…? Porque unos tipos lo hicieron"
  (ya salió en 3 videos seguidos) y nada de "Hoy te voy a contar".
- **Los 2 primeros segundos deciden todo** (el video de Apple: la gente se fue a los 3,4 s de promedio).
  Pon `"gancho_pantalla"` en el guion: el dato que sorprende en máx. 7 palabras, con la cifra entre
  asteriscos para resaltarla, ej. `"Vendió el 10% de Apple por *800 dólares*"`. Sale grande desde el
  primer cuadro hasta los 2,5 s. La primera escena es la foto más fuerte del video (nunca un logo ni
  una pantalla de título), y la voz empieza en el segundo 0 con el dato, sin silencio ni introducción.
- **30 a 40 segundos de voz (≈ 100-120 palabras), 10 a 13 escenas.** Cada escena dura 2-4 s
  (máx. 12 palabras de `texto`): la primera imagen cambia antes de los 3 segundos.
  Motivo (métricas reales): en videos de 50-60 s la gente se quedaba solo 7-13 s de promedio.
- Sigue hablándole a la persona en todo el video ("¿Y sabes cómo…?", "Ojo…", "Imagina…").
- Un giro cada 8-10 segundos, frases cortas, pausas con "…".
- Cierre con pregunta corta de dos bandos (máx. 10 palabras), sin "te leo en los comentarios"
  ni "comenta y subo la parte 2" (Instagram no paga videos que piden comentarios).
- Números escritos como se dicen ("ciento cuarenta") para que la voz los lea bien.
- Campos fijos del guion:
  `"formato": "reel"`, `"motor_voz": "kokoro"`, `"voz": "em_santa"`, `"velocidad": 1.0`,
  `"tempo": 1.0`, `"musica": "suspenso"`, `"etiqueta": "DINERO REAL · CASO VERIFICADO"`,
  `"categoria": "dinero y millonarios"`, `titulo`, `descripcion` (resumen con fechas y cifras, fuentes y
  "🤖 Animación y voz creadas con IA."), 5 hashtags, `fuentes`, y `publicar_desde` (ver abajo).
- Marca `"golpe": true` en 3-5 escenas de giro (el gancho, la amenaza, la revelación): ahí suena un
  golpe grave en la música.

### Escenas (campo `tipo`)
- `cine` (la mayoría, **al menos 8 de cada 10 escenas deben tener imagen**): `foto`
  ("fotos/<archivo>.jpg"), `titulo`, `sticker`, `credito`, `zoomDesde`/`zoomHasta` (alterna 1.0→1.25
  y 1.25→1.0: movimiento que se note). Puedes repetir una foto con otro `encuadre` y otro zoom. Para fotos horizontales: `"contener": true`.
- `nota`: nota escrita a mano que aparece letra por letra (`nota`: el texto). Para mensajes, amenazas,
  frases dichas.
- `clave`: pantalla de inicio de sesión que escribe una contraseña (`contrasena`, `revela`, `sistema`).
- `titulo` con `"ambiente": "sirenas"`: cifra o frase grande sobre luces de patrulla. Máx. 1-2 por video.
- `eleccion` con `"oscuro": true`: la pregunta final con dos opciones.
- Cada escena: `texto` (lo que dice la voz) y `resaltar` (2-4 palabras que salen en color).
- Títulos con `*asteriscos*` para la palabra en color.

### Imágenes
1. **Generador local (preferido, gratis e ilimitado):** escribe un `pedidos.json` así:
   `[{"archivo": "dinero-x-1.jpg", "prompt": "<escena en inglés>, cinematic documentary photo, dramatic lighting", "semilla": 1}]`
   y ejecuta
   `.img-env/bin/python -m modulos.imagenes_ia pedidos.json reel/public/fotos` (~1 min por imagen).
   Prompts en inglés, de lugares y objetos (billetes, monedas, discos duros, bóvedas, basureros,
   oficinas, mansiones, pantallas de bolsa). **Sin personas por defecto** (no pongas `"personas": true`). El filtro de seguridad está
   activo: si una imagen se descarta, cambia el prompt o la semilla.
2. **Fotos reales con licencia libre** (Openverse/Wikimedia) para el lugar real del caso; descárgalas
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
1. Duración 30-40 s (`ffprobe`).
2. **Que la voz se entienda en el video final**: extrae el audio a 16 kHz y transcríbelo con
   `.voz-env/bin/python -m modulos.tiempos audio16.wav salida.json`; deben salir ≥ 90 % de las
   palabras del guion. Si no, NO lo entregues (hubo un error de audio que hacía sonar la voz como
   "un monstruo").
3. Volumen integrado cerca de −14 LUFS (`ffmpeg -af ebur128`).
4. Revisa 5-6 fotogramas (gancho, 2 imágenes, nota, sirenas, cierre): que el texto no tape lo
   importante y que todo se vea oscuro y nítido.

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
4. Nunca pongas en la cola videos de los formatos viejos (ciencia, espacio, misterios, robos largos).
