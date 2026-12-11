#!/usr/bin/env bash
# Démarre Axelor, puis le chatbot DLEC s'il est configuré. Lancé automatiquement à chaque démarrage du Codespace.
# Les ports 8080 (Axelor) et 8090 (chatbot) restent privés : ce script ne change jamais leur visibilité.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || bash scripts/init-env.sh

# Attendre que le démarrage de Docker soit terminé (jusqu'à 60 s)
for _ in $(seq 1 60); do
  docker info >/dev/null 2>&1 && break
  sleep 1
done

docker compose up -d
echo "Axelor démarre. Suivre les logs : docker compose logs -f app"

# Chatbot : seulement si chatbot/.env existe (il contient les clés, il n'est jamais versionné).
# Le front n'est reconstruit que s'il manque ou si une source est plus récente que le dernier build.
if [ -f chatbot/.env ]; then
  APP=chatbot/web/app
  BUILD=--no-build
  if [ ! -f "$APP/dist/index.html" ] || \
     [ -n "$(find "$APP/src" "$APP/index.html" "$APP/package.json" "$APP/tailwind.config.js" \
             -newer "$APP/dist/index.html" -print -quit)" ]; then
    BUILD=
  fi
  bash chatbot/web/run.sh --detach $BUILD \
    || echo "Chatbot : échec du lancement, relancer à la main : bash chatbot/web/run.sh --detach"
else
  echo "Chatbot non lancé : chatbot/.env manquant (modèle : chatbot/.env.example)."
fi

if [ -n "${CODESPACE_NAME:-}" ]; then
  DOMAIN=${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}
  echo "URL Axelor  : https://${CODESPACE_NAME}-8080.${DOMAIN}"
  if [ -f chatbot/.env ]; then echo "URL chatbot : https://${CODESPACE_NAME}-8090.${DOMAIN}"; fi
fi
