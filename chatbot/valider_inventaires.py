"""Valide les inventaires de départ d'un profil (le stock entre dans les emplacements), en admin.

  python valider_inventaires.py [profil]        # profil dlec par défaut
Compte : ADMIN_USER / ADMIN_PASSWORD de chatbot/.env. Même outil que dans la conversation
(valider_inventaires) : aperçu affiché, puis exécution.
"""
import json
import os
import sys

from dotenv import load_dotenv

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dlec_tools.registry import call  # noqa: E402
from dlec_tools.session import UserSession  # noqa: E402

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
profil = sys.argv[1] if len(sys.argv) > 1 else "dlec"
admin = UserSession(os.environ.get("ADMIN_USER", "admin"), os.environ["ADMIN_PASSWORD"])
for confirm in (False, True):
    out = json.loads(call(admin, "valider_inventaires", json.dumps({"profil": profil, "confirmer": confirm})))
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if "erreur" in out:
        sys.exit(1)
out = json.loads(call(admin, "etat_installation", json.dumps({"profil": profil})))
print("\n".join(f"{e['etape']:<12} {e['etat']}" for e in out["etapes"]))
