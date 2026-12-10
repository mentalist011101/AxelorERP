#!/bin/sh
# Lance le front du chatbot DLEC : polices, build du front, puis serveur FastAPI sur le port 8090
# (il sert le build et /api). Sans node ni python sur la machine, tout passe par des conteneurs jetables.
#   bash chatbot/web/run.sh            serveur au premier plan (Ctrl+C pour arrêter)
#   bash chatbot/web/run.sh --detach   serveur en arrière-plan (conteneur « dlec-chat »)
#   bash chatbot/web/run.sh --no-build sans reconstruire le front
set -e
WEB=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$WEB/../.." && pwd)
PORT=${CHAT_PORT:-8090}
DETACH=; BUILD=1
for a in "$@"; do
  case "$a" in --detach) DETACH=1 ;; --no-build) BUILD= ;; esac
done
[ -f "$ROOT/chatbot/.env" ] || { echo "chatbot/.env manquant (voir chatbot/.env.example)"; exit 1; }

if [ -n "$BUILD" ]; then
  sh "$WEB/app/scripts/fetch-fonts.sh" || echo "Polices non téléchargées : la police du système sera utilisée."
  if command -v npm >/dev/null 2>&1; then
    (cd "$WEB/app" && npm ci --no-audit --no-fund && npm run build)
  else
    docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e npm_config_cache=/tmp/npm -v "$WEB/app":/app -w /app \
      node:20-slim sh -c "npm ci --no-audit --no-fund >/dev/null && npm run build"
  fi
fi

CMD="python -m uvicorn web.server.main:app --host 0.0.0.0 --port $PORT --no-access-log"
if command -v python3 >/dev/null 2>&1 && [ -z "$DETACH" ]; then
  cd "$ROOT/chatbot"
  python3 -m pip install -q -r requirements.txt -r web/server/requirements.txt
  exec python3 -m uvicorn web.server.main:app --host 0.0.0.0 --port "$PORT" --no-access-log
fi
docker rm -f dlec-chat >/dev/null 2>&1 || true
set -- --name dlec-chat --network host -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$ROOT":/r -w /r/chatbot python:3.12-slim \
  sh -c "pip install -q --user -r requirements.txt -r web/server/requirements.txt >/dev/null 2>&1; exec $CMD"
if [ -n "$DETACH" ]; then
  docker run -d --restart unless-stopped "$@" >/dev/null
  echo "Serveur lancé en arrière-plan : http://localhost:$PORT (journaux : docker logs -f dlec-chat)"
else
  exec docker run --rm -it "$@"
fi
