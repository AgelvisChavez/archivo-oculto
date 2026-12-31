# Proceso diario del "cerebro" (HISTORIA REAL contada en 3D con código)

> **Desde el 31 dic. 2026, por pedido del dueño: historias reales que atrapen, sobre muertes, dinero y mujeres**
> (crímenes, fortunas, estafas, desapariciones, mujeres con vidas impactantes). Las curiosidades de ciencia o
> naturaleza ya NO se usan. Sigue siendo UNA historia contada por video (no una lista de datos).
> Formato y modelo: ver Módulo 3. Si algo de `contenido/ESTILO.md` choca con esto, manda este archivo.

Este archivo son las instrucciones que sigue Claude cada día para crear los Reels.
Por qué: en las métricas, las historias llegaron a más cuentas y se vieron más tiempo que los datos sueltos.

## Preparación
```bash
export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt        # solo en servidores de Claude
bash herramientas/instalar_voz.sh                     # .voz-env, .kokoro-env, .qwen-env (tarda unos minutos la 1.ª vez)
(cd reel && npm ci --silent)                          # Remotion
git fetch origin cola-videos
```
Lee `datos/metricas.json` (si existe), `datos/estado.json` y la lista de `contenido/guiones/` para
**no repetir datos**.

## Módulo 0 – Mejorar un poco cada día (pedido del dueño, 27 dic. 2026)
1. Compara en `datos/metricas.json` los últimos 7 videos: alcance (`reach`), segundos vistos (`retencion_seg`)
   y compartidos (`shares`). Con tan pocas vistas una diferencia pequeña no prueba nada: dilo así.
2. Lee `datos/aprendizajes.md`. Si el video de una prueba anterior ya tiene 2 días publicado, anota su resultado.
3. Elige **una sola mejora** para el video de hoy (gancho, ritmo, primera imagen, movimiento de cámara, detalle del
   3D, duración o cierre) y anótala con fecha, qué cambia y qué esperas. Repite lo que funcione, quita lo que no.
4. No cambies por tu cuenta la voz, el tema ni el formato 3D: esos los decide el dueño.

## Módulo 1 – Elegir la historia
1. UNA historia real sobre muertes, dinero o mujeres, con un gancho fuerte en el primer segundo y un final que
   deje una pregunta. La historia se entiende completa: quién, qué hizo, cómo se descubrió y cómo acabó.
   **CON MALDAD (dueño, 31 dic. 2026: «los videos son muy aburridos»):** un villano claro, qué hizo y cómo engañaba,
   tensión que sube, ambiente oscuro (silueta amenazante, ojos rojos, rojo y sombras), `"musica": "suspenso"`, voz
   grave e intrigante y un golpe final. Sin inventar hechos y sin sangre. Modelo: `2027-01-01-belle-gunness`.
2. Para que Instagram y Facebook no la limiten: sin sangre, cuerpos ni detalles de violencia, nada sexual y sin
   centrarse en niños víctimas. Para no acusar a nadie: casos antiguos o ya juzgados, y lo no probado se dice como duda.
3. Si hay métricas, prioriza lo que tuvo más alcance y retención. No repitas temas.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatas: título, gancho, por qué engancha, nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (periódicos, archivos, museos, universidades,
  medios de historia, enciclopedias). Sin 2 fuentes, se descarta.
- Cada número del guion tiene que estar en las fuentes. Lo dudoso o "según algunos" no entra.
- `fuentes` en el guion es una lista de objetos `{"nombre": "nasa.gov", "url": "https://..."}`
  (si son textos sueltos, el publicador falla).
- Nada de consejos médicos ni de salud.

## Módulo 2B – Storytelling: el bucle de dopamina (pedido del dueño, 31 dic. 2026)
Aplica a TODOS los guiones nuevos, antes de escribir las escenas. Es la base fija del guion, no cuenta como la mejora
del día del Módulo 0. Resumen con palabras propias de un reel de @bigshortmedia
(https://www.instagram.com/reel/Df9masghkal/); las adaptaciones a este canal son nuestras.

| Paso | Qué hace | Cómo se aplica aquí |
|---|---|---|
| 1. Apuestas | Al espectador le tiene que importar | Tres cosas: un personaje a quien seguir, algo que puede perder y una urgencia. No hace falta que sea de vida o muerte, sí que le toque de cerca (dinero, familia, confianza, amor) |
| 2. Gran pregunta | Da curiosidad y ganas de seguir | Da solo el contexto justo para que él mismo se la haga («¿adónde fueron todos?»). No la respondas enseguida |
| 3. Giro mental | Es lo que engancha de verdad | Piensa qué va a suponer un espectador normal (A) y revela B. Cuanto más contraste entre A y B, mejor |
| 4. Reenganche | No lo deja irse tras el giro | En cuanto se cierra una pregunta, abre otra, en la misma escena o en la siguiente |

**No es un solo bucle: van en cascada.** Reparto orientativo para 7-10 escenas:
- **1-2:** apuestas y gran pregunta. El gancho sigue en la primera frase; el contexto va después, nunca antes.
- **3-4:** pistas que empujan a creer A.
- **5:** primer giro (B), que abre una pregunta más grande.
- **6-8:** sube la tensión, segundo giro y reenganche.
- **Última:** responde lo que se sabe y cierra con la pregunta final.

**Antes de escribir**, anota en `contenido/ideas/AAAA-MM-DD.md`, para la historia elegida: personaje, riesgo, urgencia,
gran pregunta, A → B de cada giro y con qué frase reenganchas. Si falta alguno, busca otro ángulo u otra historia.

**Comprobación:** lee el guion escena por escena. Si al terminar una no queda ninguna pregunta abierta (salvo la última),
reescríbela. Si el giro se adivina desde el principio, cambia el orden en que das los datos.

**Límites:** el giro sale de ordenar bien hechos reales, nunca de inventar ni de afirmar algo falso para engañar (A la supone
el espectador; no la digas como un hecho). La urgencia también tiene que ser real. Siguen mandando las 2 fuentes y las 110-160 palabras.

## Módulo 3 – Guion y escena 3D (vigente desde el 28 dic. 2026, por pedido del dueño)
**Todos los videos: una sola historia contada en 3D hecho con código**, sin fotos ni imágenes de IA.
Modelos a copiar: `contenido/guiones/2026-12-28-cueva-de-los-cristales.json` + `reel/src/historias/cuevaCristales.tsx`
y `reel/src/historias/tunguska.tsx` (el primero fue `luzDelSol.tsx`).
Las reglas de historia y verificación son las de arriba. Dibuja lugares, objetos y siluetas (casas, cartas,
billetes, monedas, trenes, fuego) con fondo oscuro. Sin caras de personas reales.

### Guion `contenido/guiones/AAAA-MM-DD-<slug>.json`
- 110-160 palabras (45-62 s), 7-9 escenas. Gancho que te hable a ti en la primera frase; cierre con pregunta.
- Campos fijos: `"formato": "reel"`, `"composicion": "Historia"`, `"historia": "<clave>"`,
  `"motor_voz": "gemini"`, `"voz": "Aoede"` (la voz que eligió el dueño el 27 dic. 2026: NO la cambies),
  `estilo_voz` igual al de `2027-01-01-belle-gunness.json` (no añadas texto después de «Lee exactamente este texto:», lo lee en voz alta), `"tempo": 1.18`, `"solo_voz": true`, `"musica": "suspenso"`, `titulo`, `descripcion`
  (con fuentes y "🤖 Animación y voz creadas con IA."), 5 hashtags, `fuentes`, `publicar_desde`.
- Cada escena: `{"toma": "<nombre>", "texto": "...", "resaltar": [...]}`. Números escritos como se dicen.

### Escena 3D `reel/src/historias/<clave>.tsx`
- Exporta un `Historia3D` (`Escena`, `Contador`, `fuentes`) y regístralo en `reel/src/historias/index.ts`.
- Usa las piezas de `reel/src/kit3d.tsx` (Camara, Puntos, Brillo, Cifra, suave, y `Faceta`/`Cielo` para rocas,
  cristales, árboles y cielos con luz y niebla). Un protagonista 3D,
  cámara siempre en movimiento, contadores grandes, una `toma` distinta por escena. Son recreaciones
  ilustrativas: no inventes datos en pantalla.
- Si escribes un material propio, créalo con `useMaterial` (kit3d) y no con `<shaderMaterial uniforms>`: si no, sus
  colores y su animación se quedan congelados en el primer fotograma. Revisa siempre el video seguido, no solo fotos sueltas.
- Antes de renderizar: `cd reel && npx tsc --noEmit -p .`

## Módulo 4 – Crear el video
```bash
python -m modulos.reel contenido/guiones/<id>.json      # voz + música + render, ~10-15 min
```
Comprobaciones OBLIGATORIAS:
1. Duración 45-65 s.
2. Transcribe el audio del video final (`.voz-env/bin/python -m modulos.tiempos audio16.wav salida.json`):
   ≥ 90 % de las palabras. Si no, no lo entregues.
3. Volumen cerca de −14 LUFS.
4. Mira 8-10 fotogramas: nada fuera de cuadro, el protagonista se ve y el texto no lo tapa.
La voz Aoede necesita la clave de Gemini, guardada en el entorno de la nube como **Network secret** (host
`generativelanguage.googleapis.com`, header `x-goog-api-key`). No aparece como variable: compruébala con una llamada real.
Si existe `contenido/voz/tomas/<id>.wav` (voz Aoede ya generada para ese mismo texto), `modulos.reel` la usa sola
y no hace falta la clave.
Si Aoede falla, **no uses otra voz ni pongas el video en la cola**: sube guion y escena a `main`, y di en el
resumen el error exacto y qué debe hacer el dueño.

## Entregar a la cola (se publica sola)
La configuración tiene `aprobacion_manual: false`: lo que entra a `cola-videos` se publica solo
en Instagram y Facebook en los turnos 07:00 / 12:30 / 19:30 (hora de Texas), máx. 3 por día.
1. Pon en el guion `"publicar_desde": "AAAA-MM-DD"` = el primer día sin video programado
   (mira los `publicar_desde` de la cola), para que salga **un video por día**.
2. En `main`: commit de guiones, ideas y la escena 3D (los .mp4 NO van en main).
   `git pull --rebase` antes de hacer push.
3. Copia `<id>.mp4` y `<id>.json` a la rama `cola-videos`:
```bash
git worktree add /tmp/cola origin/cola-videos
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
4. Nunca pongas en la cola videos de ciencia o naturaleza. Descartados: `reactor-natural-oklo` y `helio-en-el-sol`
   (no los crees aunque tengan guion).
