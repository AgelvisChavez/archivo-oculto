# Archivo Oculto – fábrica automática de Reels

Historias reales e impactantes, narradas con IA, para Instagram (y después TikTok, YouTube y Facebook).

## Cómo funciona
1. **Cerebro diario** (tarea programada de Claude): busca tendencias, investiga con 2+ fuentes,
   escribe guiones y crea los videos (`PROCESO.md`). Los deja en la rama `cola-videos`.
2. **Publicador** (GitHub Actions, cada 30 min, de 6 am a 9 pm): te manda cada video a **Telegram** con botones
   ✅ Publicar / ❌ Descartar, y publica lo aprobado a las 7:00, 12:30 y 19:30 (hora de Texas).
3. **Analista** (GitHub Actions, domingos): métricas de cada Reel → resumen por Telegram → el cerebro ajusta.

## Módulos
| Archivo | Qué hace |
|---|---|
| `PROCESO.md` | Módulos 1-3: tendencias, verificación y guiones |
| `modulos/visual.py` | Módulo 4: voz + imágenes + movimiento + subtítulos + música + etiqueta IA |
| `modulos/publicador.py` | Módulo 5: aprobación en Telegram + publicación en Instagram |
| `modulos/analista.py` | Módulo 6: métricas semanales |
| `MONETIZACION.md` | Módulo 7 |
| `config.json` | Horarios, cantidad de videos, voz, aprobación manual (sí/no) |

## Claves secretas
Nunca van en el código. En GitHub: **Settings → Secrets and variables → Actions**:
`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`, `META_TOKEN` (y opcional `FAL_KEY`). Para usarlo en tu PC: copia `.env.example` a `.env`.

## Costo (plan barato)
Voz (Microsoft Edge TTS) gratis · imágenes (Pollinations) gratis · GitHub y Telegram gratis ·
cerebro: incluido en tu plan de Claude. Mejora opcional: imágenes Flux en fal.ai ≈ $1-3/mes.
