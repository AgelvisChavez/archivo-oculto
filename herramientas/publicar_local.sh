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
cd "$BOT" && git fetch -q origin && git reset -q --hard origin/main || exit 1
git fetch -q origin cola-videos && rm -rf cola && git worktree prune && git worktree add -q cola origin/cola-videos || exit 1
COLA_DIR=cola GITHUB_REPOSITORY=AgelvisChavez/archivo-oculto PYTHONIOENCODING=utf-8 python -m modulos.publicador
git add datos/estado.json
if ! git diff --cached --quiet; then
  git -c user.name="archivo-oculto-pc" -c user.email="bot@users.noreply.github.com" commit -q -m "Estado actualizado (PC)"
  for i in 1 2 3; do git pull -q --rebase origin main && git push -q origin HEAD:main && break; sleep 5; done
fi
# limpieza: no acumular cientos de MB de videos en la copia
rm -rf cola; git worktree prune
