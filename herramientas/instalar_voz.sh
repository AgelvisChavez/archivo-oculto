#!/usr/bin/env bash
# Instala los entornos que usa el formato de robos (solo CPU):
#   .voz-env    faster-whisper (alinear subtítulos y comprobar que la voz se entiende)
#   .kokoro-env Kokoro-82M, voz de narración em_santa
#   .img-env    generador de imágenes local (modulos/imagenes_ia.py: Realistic Vision V6 + LCM-LoRA)
set -e
cd "$(dirname "$0")/.."
command -v espeak-ng >/dev/null || sudo apt-get install -y espeak-ng || apt-get install -y espeak-ng || true
CPU="--index-strategy unsafe-best-match --extra-index-url https://download.pytorch.org/whl/cpu"

ok() { [ -x "$1/bin/python" ] && "$1/bin/python" -c "$2" 2>/dev/null; }

ok .voz-env "import faster_whisper" || { uv venv -q -p 3.11 .voz-env; VIRTUAL_ENV=.voz-env uv pip install -q $CPU faster-whisper; }
ok .kokoro-env "import kokoro" || { uv venv -q -p 3.11 .kokoro-env; VIRTUAL_ENV=.kokoro-env uv pip install -q $CPU kokoro soundfile; }
ok .img-env "import diffusers, peft" || { uv venv -q -p 3.11 .img-env; VIRTUAL_ENV=.img-env uv pip install -q $CPU \
  torch diffusers transformers accelerate peft safetensors pillow; }
# Voz principal: narrador 1 (Qwen3-TTS copiando contenido/voz/narrador1.wav). Necesita su propio entorno (transformers fijo).
ok .qwen-env "import qwen_tts" || { uv venv -q -p 3.11 .qwen-env; VIRTUAL_ENV=.qwen-env uv pip install -q $CPU torch torchaudio qwen-tts soundfile; }
echo "entornos listos: .voz-env .kokoro-env .img-env .qwen-env"
