# Proceso diario del "cerebro" (HISTORIA REAL contada en 3D con código)

> Vigente desde el 14 dic. 2026. El dueño eligió un solo tema por 2 semanas: **ciencia y datos curiosos**.
> Los formatos de dinero, robos y misterios quedan SOLO como archivo: no se usan para videos nuevos.
> **Desde el 22 dic. 2026, por pedido del dueño: cada video CUENTA UNA HISTORIA real que explica algo
> interesante de ciencia o naturaleza** (no una lista de datos).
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

## Módulo 1 – Elegir la historia
1. UNA historia real con un misterio o problema al principio y una explicación de ciencia al final
   (ej.: el lago que mató a un pueblo mientras dormía). Sin inventar nada, sin nombrar personas, sin escenas gráficas.
2. Tiene que dar ganas de contarla a un amigo y poder dibujarse en 3D con formas sencillas.
3. Si hay métricas, prioriza lo que tuvo más alcance y retención. No repitas temas.
4. Escribe en `contenido/ideas/AAAA-MM-DD.md` 3 candidatas: título, gancho, por qué engancha, nota 1-10.

## Módulo 2 – Verificador
- Mínimo **2 fuentes confiables** (revistas científicas, universidades, museos, NASA, National
  Geographic, enciclopedias). Sin 2 fuentes, se descarta.
- Cada número del guion tiene que estar en las fuentes. Lo dudoso o "según algunos" no entra.
- `fuentes` en el guion es una lista de objetos `{"nombre": "nasa.gov", "url": "https://..."}`
  (si son textos sueltos, el publicador falla).
- Nada de consejos médicos ni de salud.

## Módulo 3 – Guion y escena 3D (vigente desde el 28 dic. 2026, por pedido del dueño)
**Todos los videos: una sola historia contada en 3D hecho con código**, sin fotos ni imágenes de IA.
Modelo a copiar: `contenido/guiones/2026-12-26-luz-del-sol.json` + `reel/src/historias/luzDelSol.tsx`.
El tema y las reglas de historia y verificación siguen igual. Elige historias que se puedan dibujar
con formas sencillas (espacio, planetas, océano, rocas, partículas, el cuerpo por dentro).

### Guion `contenido/guiones/AAAA-MM-DD-<slug>.json`
- 110-160 palabras (45-62 s), 7-9 escenas. Gancho que te hable a ti en la primera frase; cierre con pregunta.
- Campos fijos: `"formato": "reel"`, `"composicion": "Historia"`, `"historia": "<clave>"`,
  `"motor_voz": "qwen"`, `"voz_referencia": "contenido/voz/narrador1.wav"` (la voz que eligió el dueño:
  NO la cambies), `"tempo": 1.0`, `"solo_voz": true`, `"musica": "calma"`, `titulo`, `descripcion`
  (con fuentes y "🤖 Animación y voz creadas con IA."), 5 hashtags, `fuentes`, `publicar_desde`.
- Cada escena: `{"toma": "<nombre>", "texto": "...", "resaltar": [...]}`. Números escritos como se dicen.

### Escena 3D `reel/src/historias/<clave>.tsx`
- Exporta un `Historia3D` (`Escena`, `Contador`, `fuentes`) y regístralo en `reel/src/historias/index.ts`.
- Usa las piezas de `reel/src/kit3d.tsx` (Camara, Puntos, Brillo, Cifra, suave). Un protagonista 3D,
  cámara siempre en movimiento, contadores grandes, una `toma` distinta por escena. Son recreaciones
  ilustrativas: no inventes datos en pantalla.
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
Si la voz Qwen falla en este servidor, usa `"motor_voz": "kokoro", "voz": "em_santa"` (quitando
`voz_referencia`) y dilo en el resumen.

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
4. Nunca pongas en la cola videos de otros temas (dinero, robos, misterios) mientras dure este tema.
