#!/usr/bin/env bash
# Instala Blender (render 3D por línea de comandos) y las piezas 3D de Remotion.
# Uso: bash herramientas/instalar_3d.sh   (Linux x64)
set -euo pipefail
VER="${BLENDER_VER:-5.3.0}"; SERIE="${VER%.*}"
DEST="${BLENDER_DIR:-$HOME/blender-$VER-linux-x64}"
if [ ! -x "$DEST/blender" ]; then
  curl -fL "https://download.blender.org/release/Blender$SERIE/blender-$VER-linux-x64.tar.xz" | tar -xJ -C "$(dirname "$DEST")"
fi
ln -sf "$DEST/blender" /usr/local/bin/blender 2>/dev/null || echo "Añade $DEST a tu PATH"
"$DEST/blender" --version | head -1
# 3D en Remotion (Three.js). Para renderizar: npx remotion render <id> --gl=swangle
(cd "$(dirname "$0")/../reel" && npm install)
