# Estilo de guion y voz (vigente desde diciembre 2026)

Referencia: los reels de narración continua tipo "te lo cuento como a un amigo" (ej. @proyecto_atom).
Estas reglas mandan sobre cualquier otra guía más vieja del repo.

## Voz
- **Una sola toma**: todo el guion se narra de corrido y luego se corta en escenas
  (`"motor_voz": "gemini"` o `"edge"` en el guion). Nada de generar frase por frase con pausas.
- **Ritmo ~180-195 palabras por minuto.** Con Gemini se pide en la dirección de actuación; si hace falta,
  `"tempo": 1.05-1.15`. Con edge, `"velocidad": "+30%"` aprox.
- **Motor por defecto: Kokoro, voz `em_santa`** (`"motor_voz": "kokoro", "voz": "em_santa", "velocidad": 1.0`).
  Gratis, sin límite, corre en el propio servidor (~20 s por video). Elegida por el dueño en dic. 2026.
  Kokoro no actúa emociones: el suspenso se escribe en el guion con "…" y comas.
  Instalación: `herramientas/instalar_voz.sh` (crea `.kokoro-env`).
- Alternativas: Gemini TTS (`"motor_voz": "gemini"`, necesita clave) o edge-tts (`"edge"`). La voz clonada queda solo para pruebas.
- Historias de crimen: fondo oscuro en todas las escenas (en `eleccion`, `"oscuro": true`).

## Guion
- **Escrito como se habla, no como se lee.** Frases encadenadas con "y", "pero", "porque", "o sea", "pero ojo",
  "y ahí viene lo raro". Segunda persona: "te acuestas temprano, duermes tus ocho horas… y ahí siguen".
- **Gancho directo en la primera frase**, sin "¿sabías que…?" ni "hoy te cuento".
  Ej.: "Si tienes ojeras, dormir más no te las va a quitar."
- 45 a 70 segundos (≈ 140-220 palabras). Cada 3-4 segundos, un dato o giro nuevo.
- Números escritos como se dicen ("mil trescientas cincuenta toneladas").
- Cierre con pregunta de dos bandos y una acción ("envíaselo a ese amigo que…", "comenta A o B").
- Solo hechos con 2 o más fuentes fiables; sin caras reales identificables, nada gráfico, nada difamatorio.
- Descripción con "🤖 Animación y voz creadas con IA" y créditos de fotos.
