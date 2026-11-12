#!/usr/bin/env bash
# Restaure une sauvegarde faite par backup.sh (efface la base actuelle !).
# Usage : bash scripts/restore.sh backups/axelor-db-XXXX.dump [backups/axelor-data-XXXX.tar.gz]
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

DB_DUMP="${1:?Usage : bash scripts/restore.sh <fichier.dump> [fichier-data.tar.gz]}"
DATA_TAR="${2:-}"

[ -f "$DB_DUMP" ] || { echo "Fichier introuvable : $DB_DUMP"; exit 1; }
read -r -p "La base actuelle va être EFFACÉE et remplacée. Continuer ? (oui/non) " ok
[ "$ok" = "oui" ] || { echo "Annulé."; exit 0; }

docker compose stop app
docker compose up -d postgres
until docker compose exec -T postgres pg_isready -U "$POSTGRES_USER" >/dev/null 2>&1; do sleep 2; done

echo "Recréation de la base..."
docker compose exec -T postgres dropdb -U "$POSTGRES_USER" --if-exists "$POSTGRES_DB"
docker compose exec -T postgres createdb -U "$POSTGRES_USER" -O "$POSTGRES_USER" "$POSTGRES_DB"

echo "Restauration..."
docker compose exec -T postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner < "$DB_DUMP"

if [ -n "$DATA_TAR" ]; then
  echo "Restauration des fichiers joints..."
  docker run --rm -v axelor_app_data:/data -v "$(cd "$(dirname "$DATA_TAR")" && pwd)":/backup alpine \
    sh -c "rm -rf /data/* && tar xzf /backup/$(basename "$DATA_TAR") -C /data"
fi

docker compose start app
echo "Terminé. Axelor redémarre : docker compose logs -f app"
