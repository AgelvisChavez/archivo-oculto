# Estado del proyecto y pasos pendientes (para continuar en otra sesión)

## Ya hecho
- Código completo en este repo (ver README.md y PROCESO.md). Video de prueba "Vuelo 19" en la rama `cola-videos`.
- Tarea programada diaria de Claude (5:23 am hora de Texas) que crea 2 Reels y los sube a `cola-videos`.
- GitHub Actions: publicador (cada 30 min, 6am-9pm CT) y analista (domingos). Esperan los secretos.
- El bot de Telegram detecta solo al dueño con /start (no hace falta TELEGRAM_CHAT_ID).

## Pendiente (el dueño debe iniciar sesión él mismo; nunca pedir contraseñas en el chat)
1. Telegram: crear bot con @BotFather (/newbot, nombre "Archivo Oculto Aprobador",
   usuario tipo archivo_oculto_aprob_bot), tocar Iniciar en el bot, y guardar el token como secreto
   `TELEGRAM_TOKEN` en https://github.com/AgelvisChavez/archivo-oculto/settings/secrets/actions/new
2. Instagram (cuenta vieja "Verama Tienda"): archivar publicaciones, nombre "Archivo Oculto",
   usuario archivo.oculto (o alternativa), foto assets/marca/foto_perfil.jpg, bio de README,
   cambiar a cuenta profesional > Creador, crear página de Facebook "Archivo Oculto" y conectarla.
3. Meta: app en developers.facebook.com (tipo Business), permisos instagram_basic,
   instagram_content_publish, instagram_manage_insights, pages_show_list, pages_read_engagement,
   business_management; token de usuario de larga duración -> token de PÁGINA (no expira) ->
   guardarlo como secreto `META_TOKEN`.
4. Probar: que llegue el video del Vuelo 19 a Telegram, aprobarlo y verificar la publicación.
