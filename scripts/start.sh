#!/usr/bin/env bash
# Démarre Axelor. Lancé automatiquement à chaque démarrage du Codespace.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || bash scripts/init-env.sh

# Attendre que le démarrage de Docker soit terminé (jusqu'à 60 s)
for _ in $(seq 1 60); do
  docker info >/dev/null 2>&1 && break
  sleep 1
done

docker compose up -d

# Tenter de rendre le port 8080 public pour le groupe (Codespaces uniquement).
# En cas d'échec, le faire à la main : onglet Ports > clic droit > Port Visibility > Public.
if [ -n "${CODESPACE_NAME:-}" ] && command -v gh >/dev/null 2>&1; then
  gh codespace ports visibility 8080:public -c "$CODESPACE_NAME" >/dev/null 2>&1 \
    && echo "Port 8080 rendu public." \
    || echo "Port 8080 : à rendre public manuellement (onglet Ports)."
  echo "URL Axelor : https://${CODESPACE_NAME}-8080.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
fi

echo "Axelor démarre. Suivre les logs : docker compose logs -f app"
