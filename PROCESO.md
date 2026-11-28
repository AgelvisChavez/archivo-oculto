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
- 40 a 65 segundos de voz (≈ 110-150 palabras), 8 a 12 escenas.
- **Gancho brutal** en la primera frase (dato concreto + misterio).
- Frases cortas, suspenso creciente, **giro final**, y cierra con **una pregunta** para comentarios.
- Si algo no está confirmado, el guion lo dice en voz ("según la leyenda…", "nunca se probó…").
- Título, descripción (con "🤖 Imágenes y voz creadas con IA") y 5 a 10 hashtags en español.
- Prompts de imagen en inglés, cinematográficos. **Nunca** caras de personas reales identificables:
  usar siluetas, de espaldas, manos, objetos, lugares. Nada gráfico ni violento explícito.
- Nada de noticias falsas, difamación ni acusaciones a personas vivas.

## Módulo 4 – Crear el video
```bash
python -m modulos.visual contenido/guiones/<id>.json
```
Revisa 3-4 fotogramas (ffmpeg) para comprobar que las imágenes tienen sentido; si una es mala,
borra `contenido/trabajo/<id>/img_XX.jpg`, mejora el prompt y vuelve a correr.

## Entregar a la cola de aprobación
1. En `main`: commit de los guiones e ideas (los videos NO van en main).
2. Copia `<id>.mp4` y el guion `<id>.json` a la rama `cola-videos` y haz push:
```bash
git worktree add /tmp/cola origin/cola-videos 2>/dev/null || git worktree add --orphan -b cola-videos /tmp/cola
cp contenido/videos/<id>.mp4 contenido/guiones/<id>.json /tmp/cola/
cd /tmp/cola && git add . && git commit -m "Cola: <id>" && git push origin HEAD:cola-videos
```
GitHub Actions los enviará solos a Telegram para que el dueño los apruebe con un clic.
