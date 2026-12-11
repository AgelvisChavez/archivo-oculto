#!/bin/bash
# Respaldo del publicador: lo ejecuta el Programador de tareas de Windows cada 30 min (6am-9pm),
# porque GitHub a veces se salta su cron durante horas. Usa una copia aparte del repo para no
# tocar tu carpeta de trabajo. Comparte datos/estado.json con GitHub, así nunca publica dos veces.
BOT="$HOME/archivo-oculto-bot"
LOG="$BOT-log.txt"
exec >> "$LOG" 2>&1
echo "==== $(date '+%Y-%m-%d %H:%M:%S')"
h=$(date +%H); [ "$h" -lt 6 ] || [ "$h" -ge 22 ] && { echo "fuera de horario"; exit 0; }
[ -d "$BOT/.git" ] || git clone -q https://github.com/AgelvisChavez/archivo-oculto.git "$BOT" || exit 1
cp "$HOME/Documents/archivo-oculto/.env" "$BOT/.env"   # credenciales (no se suben: .env está en .gitignore)
cd "$BOT" || exit 1
git rebase --abort 2>/dev/null   # por si una versión anterior dejó un rebase a medias
git fetch -q origin && git reset -q --hard origin/main || exit 1
git fetch -q origin cola-videos && rm -rf cola && git worktree prune && git worktree add -q cola origin/cola-videos || exit 1
COLA_DIR=cola GITHUB_REPOSITORY=AgelvisChavez/archivo-oculto PYTHONIOENCODING=utf-8 python -m modulos.publicador
# Guardar: GitHub guarda el mismo archivo. Si guardó mientras corría esto, se junta con lo suyo en vez de chocar.
if ! git diff --quiet -- datos/estado.json; then
  cp datos/estado.json "$BOT-estado.json"
  for i in 1 2 3; do
    git fetch -q origin main && git reset -q --hard origin/main \
      && PYTHONIOENCODING=utf-8 python -m modulos.fusionar_estado "$BOT-estado.json" datos/estado.json \
      && git add datos/estado.json || { sleep 5; continue; }
    git diff --cached --quiet && break
    git -c user.name="archivo-oculto-pc" -c user.email="bot@users.noreply.github.com" commit -q -m "Estado actualizado (PC)" \
      && git push -q origin HEAD:main && break
    sleep 5
  done
fi
# limpieza: no acumular cientos de MB de videos en la copia
rm -rf cola; git worktree prune
