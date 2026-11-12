#!/usr/bin/env bash
# Sauvegarde la base PostgreSQL et les fichiers joints d'Axelor dans backups/.
# Usage : bash scripts/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

STAMP="$(date +%Y%m%d-%H%M)"
mkdir -p backups

echo "Sauvegarde de la base..."
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" \
  > "backups/axelor-db-${STAMP}.dump"

echo "Sauvegarde des fichiers joints..."
docker run --rm -v axelor_app_data:/data:ro -v "$PWD/backups":/backup alpine \
  tar czf "/backup/axelor-data-${STAMP}.tar.gz" -C /data .

ls -lh backups/*"${STAMP}"*
echo "Terminé. Télécharge ces fichiers (clic droit > Download) pour les garder hors du Codespace."
