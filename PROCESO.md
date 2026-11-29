# Proceso diario del "cerebro" (módulos 1, 2 y 3)

Este archivo son las instrucciones que sigue Claude cada día (tarea programada) para crear los Reels.
Cuenta: **Archivo Oculto**, historias reales e impactantes en español latino.

## Preparación
```bash
pip install -q -r requirements.txt
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt   # solo en servidores de Claude
git fetch origin cola-videos || true
```
Lee `datos/metricas.json` (si existe) y `datos/estado.json`, y la lista de guiones ya hechos
en `contenido/guiones/` para **no repetir historias**.

## Módulo 1 – Buscador de tendencias
1. Busca en la web qué historias/formatos están funcionando ESTA semana en Reels, TikTok y YouTube Shorts
   (misterios, desapariciones, historia increíble, rescates, descubrimientos, casos inexplicables, curiosidades).
   Revisa también efemérides: aniversarios de casos en los próximos 7 días (se viralizan más).
2. Si hay métricas, prioriza las categorías con más vistas, compartidos y retención; evita las que fallaron.
3. Elige **3 historias candidatas** y escribe en `contenido/ideas/AAAA-MM-DD.md`: título, categoría,
   por qué puede ser viral (gancho, emoción, curiosidad, aniversario, tendencia) y nota 1-10.

## Módulo 2 – Investigador / verificador
Para las `videos_por_dia_a_crear` mejores (ver `config.json`):
- Mínimo **2 fuentes confiables** independientes (organismos oficiales, archivos, museos, prensa seria,
  enciclopedias). Guarda los enlaces. Si no hay 2 fuentes, **descarta** la historia.
- Separa lo **confirmado** de lo que es **leyenda, hipótesis o no probado**.

## Módulo 3 – Guionista
Crea `contenido/guiones/AAAA-MM-DD-slug.json` con el mismo formato que
`contenido/guiones/2026-11-28-vuelo-19.json`. Reglas:
- 35 a 55 segundos de voz (≈ 95-140 palabras), 8 a 11 escenas. Más corto = más gente lo ve
  completo, y Instagram empuja los Reels que se ven hasta el final.
- **Gancho brutal** en la primera frase, que se entienda en menos de 2 segundos (dato concreto +
  misterio). Nada de introducciones ("Hoy te voy a contar…"): el video arranca en el hecho.
- **Bucle abierto** en las primeras 3 escenas: una promesa que solo se cumple al final
  ("pero lo más extraño llegó después…", "y el informe oficial dijo algo que nadie esperaba").
- Frases cortas, suspenso creciente, **giro final**, y cierra con **una pregunta** para comentarios
  que tenga dos bandos (que la gente discuta), no una pregunta de sí/no.
- Si se puede, que la última frase enlace con la primera, para que el video se repita solo sin que se note.
- Si algo no está confirmado, el guion lo dice en voz ("según la leyenda…", "nunca se probó…").
- Título, descripción (con "🤖 Imágenes y voz creadas con IA") y 5 a 10 hashtags en español.
- Prompts de imagen en inglés, cinematográficos. **Nunca** caras de personas reales identificables:
  usar siluetas, de espaldas, manos, objetos, lugares. Nada gráfico ni violento explícito.
- Nada de noticias falsas, difamación ni acusaciones a personas vivas.

### Gráficos de cada escena (estilo "expediente", OBLIGATORIO)
Cada escena lleva, además de `texto` y `prompt`, campos para los gráficos animados.
Ejemplo completo: `contenido/ejemplos/vuelo-19-motion.json`.
- `publicar_desde` (opcional, en la raíz): fecha `AAAA-MM-DD`. El publicador no lo sube antes de ese día y sube
  como máximo un video programado por día (ideal para aniversarios). Sin este campo, se publica en el próximo horario libre.
- `caso` (en la raíz del guion, no en la escena): número de expediente de 3 cifras que sale en la cabecera
  ("ARCHIVO OCULTO · 019") y en cada panel. Usa uno distinto por video (ej. el siguiente al último usado).
- `resaltar`: 1-3 palabras de esa frase que salen en NARANJA en los subtítulos (las de más impacto).
- `ov`: el panel animado de la escena. Alterna tipos; no repitas el mismo dos escenas seguidas.
  - `contador`: `titulo`, `num` (número), `label`, opcional `extra` (texto rojo), `t_cuenta` (seg. que tarda en subir).
    **Úsalo en la escena 1** con el dato más impactante (`t_cuenta: 0.6`) para el gancho.
  - `expediente`: `titulo` (ej. "expediente.txt"), `lineas` (2-4 líneas cortas tipo ficha, máx. 28 caracteres).
  - `reloj`: `titulo`, `hora` (ej. "19:30" o un año "1945"), `label`.
  - `combustible`: `titulo` (barra que se vacía + señal que se pierde; para "se acaba el tiempo/aire/señal").
  - `brujula`: `titulo`, `label` (aguja descontrolada; para desorientación).
  - `mapa`: `titulo`, `origen` (punto de partida), opcional `supuesto` (dónde se creía que estaba),
    `destino` (texto del punto final, ej. "¿AQUÍ?"). Etiquetas cortas, máx. 16 caracteres.
  - `sello`: `titulo`, `sello` (ej. "CAUSA DESCONOCIDA", "CASO CERRADO"), `t_sello` (seg.). Opcional
    `lugares`: 3 nombres para dibujar un triángulo; sin `lugares` sale un documento con renglones tachados.
  - `veredicto`: `titulo`, `lineas`: `[["TEXTO", true/false], …]` (✓ naranja / ✗ rojo). Ideal para separar
    lo confirmado de la leyenda.
  - `cta`: solo en la ÚLTIMA escena (pregunta final + caja de comentario). `pregunta`: la pregunta en pantalla en
    2 líneas cortas (máx. 14 caracteres cada una) y debe coincidir con lo que dice la voz, ej. `["¿UNA OLA", "O ALGO MÁS?"]`. `comentario`: respuesta de
    ejemplo que se escribe sola en la caja (máx. 30 caracteres, que invite a opinar distinto).
- `sticker` (opcional, en 3-4 escenas): 1-3 palabras en mayúsculas ("JAMÁS VOLVIERON", "NI UN RESTO").
  `sticker_rojo: true` para el momento más fuerte. `t_sticker` (0-1) = en qué parte de la escena aparece.
  Mientras el sticker está en pantalla, se ocultan los subtítulos que repiten sus palabras (no salen dos veces).
- Estilo visual (lo aplica el código, no hay que tocarlo): gradación de color común a todas las imágenes,
  paneles tipo ficha de archivo, un solo destello (en el sello), rebotes suaves y stickers fuera de la zona
  derecha donde Instagram pone sus botones.
- Todo número que aparezca en un gráfico debe estar verificado igual que el guion.

## Módulo 4 – Crear el video
```bash
python -m modulos.motion contenido/guiones/<id>.json
```
(El estilo anterior, solo imágenes, sigue disponible con `python -m modulos.visual`.)
Revisa 3-4 fotogramas (ffmpeg) para comprobar que las imágenes y los gráficos se ven bien y que ningún
texto se sale de la pantalla; si una imagen es mala, borra `contenido/trabajo/<id>/img_XX.jpg`,
mejora el prompt y vuelve a correr.

## Entregar a la cola de aprobación
1. En `main`: commit de los guiones e ideas (los videos NO van en main).
2. Copia `<id>.mp4` y el guion `<id>.json` a la rama `cola-videos` y haz push:
```bash
git worktree add /tmp/cola origin/cola-videos 2>/dev/null || git worktree add --orphan -b cola-videos /tmp/cola
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
GitHub Actions los enviará solos a Telegram para que el dueño los apruebe con un clic.
