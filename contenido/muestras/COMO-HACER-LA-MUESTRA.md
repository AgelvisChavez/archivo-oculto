# Muestra gratis: camarón mantis con voz Gemini y clips reales

Solo para comparar con el video del 16 dic. NO va a la cola.

1. En el `.env` (gratis): `GEMINI_API_KEY=` (aistudio.google.com) y `PIXABAY_API_KEY=` (pixabay.com/api/docs).
2. Bajar los 3 clips y mirarlos:
   ```
   python -m modulos.clips_libres "mantis shrimp" mantis-1
   python -m modulos.clips_libres "mantis shrimp coral" mantis-2
   python -m modulos.clips_libres "mantis shrimp eyes" mantis-3
   ```
   Pon el autor de `reel/public/clips/creditos.json` en el `credito` de cada escena `clip`.
3. Crear el video: `python -m modulos.reel contenido/muestras/muestra-mantis-gratis.json`
4. Subir el .mp4 a la rama `revision-videos` para que el dueño lo vea.
