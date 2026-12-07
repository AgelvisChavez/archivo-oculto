#!/usr/bin/env bash
# Instala el entorno de voz clonada (Chatterbox Multilingual + faster-whisper, solo CPU) en .voz-env
set -e
cd "$(dirname "$0")/.."
[ -x .voz-env/bin/python ] && .voz-env/bin/python -c "import chatterbox, faster_whisper" 2>/dev/null && { echo "voz: ya instalado"; exit 0; }
uv venv -q -p 3.11 .voz-env
VIRTUAL_ENV=.voz-env uv pip install -q --index-strategy unsafe-best-match \
  --extra-index-url https://download.pytorch.org/whl/cpu chatterbox-tts faster-whisper "setuptools<70"
uv venv -q -p 3.11 .enh-env
VIRTUAL_ENV=.enh-env uv pip install -q --index-strategy unsafe-best-match \
  --extra-index-url https://download.pytorch.org/whl/cpu resemble-enhance
echo "voz: instalado"
# Voz de narración principal: Kokoro-82M (voz em_santa)
command -v espeak-ng >/dev/null || sudo apt-get install -y espeak-ng || true
[ -x .kokoro-env/bin/python ] || { uv venv -q -p 3.11 .kokoro-env && VIRTUAL_ENV=.kokoro-env uv pip install -q kokoro soundfile; }
