#!/bin/sh
# Tests Playwright du front, dans le conteneur officiel (Chromium inclus). Le serveur doit tourner sur 8090.
# Usage : bash chatbot/web/tests/run_e2e.sh [ecrans vente refus caisse_mtn caisse_especes gerant admin]
#         bash chatbot/web/tests/run_e2e.sh --captures avant|apres [connexion gerant caisse vendeur]
set -e
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
SCRIPT=e2e.py
if [ "$1" = "--captures" ]; then SCRIPT=captures_v3.py; shift; fi
docker run --rm --network host --ipc=host -u "$(id -u):$(id -g)" -e HOME=/tmp -e PYTHONUNBUFFERED=1 \
  -v "$ROOT":/r -w /r/chatbot/web/tests mcr.microsoft.com/playwright/python:v1.48.0-noble \
  sh -c "pip install -q --user --break-system-packages playwright==1.48.0 requests >/dev/null 2>&1; python3 $SCRIPT $*"
