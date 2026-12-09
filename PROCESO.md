# Proceso diario del "cerebro" (formato ROBOS Y CRÍMENES REALES)

> Vigente desde diciembre 2026. Los formatos anteriores (ciencia/espacio en 3D con Blender,
> misterios con `modulos/motion.py`) quedan SOLO como archivo: no se usan para videos nuevos.
> El estilo de voz y guion está también en `contenido/ESTILO.md`.

Este archivo son las instrucciones que sigue Claude cada día (tarea programada) para crear los Reels.
Tema de la cuenta: **robos, estafas y crímenes reales** contados como si le hablaras al público,
en español latino, con imágenes cinematográficas oscuras, voz Kokoro y música de suspenso.
Modelos de referencia: `contenido/guiones/2026-12-18-robo-louvre.json` (el que mejor funcionó),
`2026-12-20-robo-securitas.json` y `2026-12-17-robo-del-siglo.json`.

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
1. Busca casos reales de: robos y atracos famosos, golpes con planes ingeniosos, estafas enormes,
   fugas de prisión, secuestros con giro, crímenes que se resolvieron por un detalle tonto.
   Prioriza (a) lo que se está comentando esta semana (aniversarios, juicios, series/documentales
   nuevos, noticias), (b) casos clásicos con un giro que casi nadie conoce.
2. El caso tiene que tener **"maldad"**: tensión, amenaza, un plan frío o un giro oscuro. Lo que el
   dueño de la cuenta pidió: más oscuro y con más emoción. Lo que NO funcionó: historias "simpáticas"
   sin amenaza (Amberes 2003 con el sándwich no le gustó).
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
Crea `contenido/guiones/AAAA-MM-DD-robo-<slug>.json` copiando la estructura de los modelos. Reglas:
- **Gancho en segunda persona, hablándole al público**, con la cifra más fuerte:
  "¿Serías capaz de robar ochenta y ocho millones de euros… en siete minutos?",
  "Imagina que vas manejando de noche… te para la policía… pero no son policías."
  Seguido de "Porque unos tipos lo hicieron." Nada de "Hoy te voy a contar".
- 50 a 65 segundos de voz (≈ 150-200 palabras), 8 a 10 escenas.
- Sigue hablándole a la persona en todo el video ("¿Y sabes cómo…?", "Ojo…", "Imagina…").
- Un giro cada 8-10 segundos, frases cortas, pausas con "…".
- Cierre con pregunta de dos bandos que invite a comentar ("¿Tú qué habrías hecho…?").
- Números escritos como se dicen ("ciento cuarenta") para que la voz los lea bien.
- Campos fijos del guion:
  `"formato": "reel"`, `"motor_voz": "kokoro"`, `"voz": "em_santa"`, `"velocidad": 1.0`,
  `"tempo": 1.0`, `"musica": "suspenso"`, `"etiqueta": "ROBOS REALES · CASO VERIFICADO"`,
  `"categoria": "robos reales"`, `titulo`, `descripcion` (resumen con fechas y cifras, fuentes y
  "🤖 Animación y voz creadas con IA."), 5 hashtags, `fuentes`, y `publicar_desde` (ver abajo).
- Marca `"golpe": true` en 3-5 escenas de giro (el gancho, la amenaza, la revelación): ahí suena un
  golpe grave en la música.

### Escenas (campo `tipo`)
- `cine` (la mayoría, **al menos 6 de cada 10 escenas deben tener imagen**): `foto`
  ("fotos/<archivo>.jpg"), `titulo`, `sticker`, `credito`, `zoomDesde`/`zoomHasta` (alterna 1.0→1.15
  y 1.15→1.0). Para fotos horizontales: `"contener": true`.
- `nota`: nota escrita a mano que aparece letra por letra (`nota`: el texto). Para mensajes, amenazas,
  frases dichas.
- `clave`: pantalla de inicio de sesión que escribe una contraseña (`contrasena`, `revela`, `sistema`).
- `titulo` con `"ambiente": "sirenas"`: cifra o frase grande sobre luces de patrulla. Máx. 1-2 por video.
- `eleccion` con `"oscuro": true`: la pregunta final con dos opciones.
- Cada escena: `texto` (lo que dice la voz) y `resaltar` (2-4 palabras que salen en color).
- Títulos con `*asteriscos*` para la palabra en color.

### Imágenes
1. **Generador local (preferido, gratis e ilimitado):** escribe un `pedidos.json` así:
   `[{"archivo": "robo-x-1.jpg", "prompt": "<escena en inglés>, cinematic true crime documentary photo, night, dramatic", "semilla": 1}]`
   y ejecuta
   `.img-env/bin/python -m modulos.imagenes_ia pedidos.json reel/public/fotos` (~1 min por imagen).
   Prompts en inglés, oscuros, de lugares y objetos (patrullas, bóvedas, puertas, billetes, camiones,
   túneles). **Sin personas por defecto** (no pongas `"personas": true`). El filtro de seguridad está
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
1. Duración 50-65 s (`ffprobe`).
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
   (mira los `publicar_desde` de la cola), para que salga **un robo por día**.
2. En `main`: commit de guiones, ideas, fotos y créditos (los .mp4 NO van en main).
   `git pull --rebase` antes de hacer push.
3. Copia `<id>.mp4` y `<id>.json` a la rama `cola-videos`:
```bash
git worktree add /tmp/cola origin/cola-videos
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
4. Nunca pongas en la cola videos del formato viejo (ciencia, espacio, misterios).
