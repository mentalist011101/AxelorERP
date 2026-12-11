#!/usr/bin/env bash
# Repart d'une base Axelor VIDE (efface la base ET les fichiers joints !).
# Axelor recrée ses tables au démarrage, sans données de démonstration
# (data.import.demo-data = false dans l'image) ; le seul compte est admin/admin.
# Ensuite : python axelor_scripts/bootstrap_admin.py (mot de passe admin + clé d'API),
# puis python axelor_scripts/dlec_setup.py --all (voir axelor_scripts/INSTALLATION.md).
# Usage : bash scripts/backup.sh && bash scripts/reset-empty.sh
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

read -r -p "La base et les fichiers joints vont être EFFACÉS. Sauvegarde faite ? Continuer ? (oui/non) " ok
[ "$ok" = "oui" ] || { echo "Annulé."; exit 0; }

docker compose stop app
docker compose up -d postgres
until docker compose exec -T postgres pg_isready -U "$POSTGRES_USER" >/dev/null 2>&1; do sleep 2; done

echo "Base vide..."
docker compose exec -T postgres dropdb -U "$POSTGRES_USER" --if-exists "$POSTGRES_DB"
docker compose exec -T postgres createdb -U "$POSTGRES_USER" -O "$POSTGRES_USER" "$POSTGRES_DB"

echo "Fichiers joints effacés (y compris le repère de premier démarrage)..."
docker run --rm -v axelor_app_data:/data alpine sh -c 'rm -rf /data/* /data/.[!.]* 2>/dev/null; ls -A /data | wc -l'

docker compose start app
echo "Axelor crée ses tables (plusieurs minutes)..."
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/ws/public/app/info || true)
  [ "$code" = "200" ] && { echo "Axelor prêt."; exit 0; }
  sleep 20
done
echo "Axelor ne répond pas après 20 min : docker compose logs app"; exit 1
