#!/usr/bin/env bash
# Crée le fichier .env à partir de .env.example, avec un mot de passe PostgreSQL aléatoire.
# Ne touche pas à un .env existant (pour ne pas casser une base déjà initialisée).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  echo ".env existe déjà, rien à faire."
  exit 0
fi

# Un secret Codespaces nommé AXELOR_DB_PASSWORD est utilisé s'il existe,
# sinon on génère un mot de passe aléatoire.
PASSWORD="${AXELOR_DB_PASSWORD:-$(openssl rand -hex 16)}"

sed "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=${PASSWORD}/" .env.example > .env
chmod 600 .env
echo ".env créé (mot de passe PostgreSQL généré)."
