"""Appelle chaque outil de lecture directement (sans LLM) pour un utilisateur, et affiche le résultat.

  DLEC_USER=vendeur2 DLEC_PASSWORD=... python tests/smoke.py
Vérifie aussi qu'aucune réponse ne contient de champ sensible pour un rôle autre que gérant.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv  # noqa: E402

from dlec_tools.registry import call  # noqa: E402
from dlec_tools.session import open_session  # noqa: E402
from dlec_tools.totp import code_for  # noqa: E402

CASES = [
    ("rechercher_article", {"texte": "vélo"}),
    ("stock_article", {"produit": "VEL-001"}),
    ("articles_en_rupture", {}),
    ("mouvements_stock", {"debut": "2026-12-01"}),
    ("ventes_du_jour", {}),
    ("meilleures_ventes", {}),
    ("detail_commande", {"numero": "DV260003"}),
    ("factures_impayees", {}),
    ("rechercher_client", {"texte": "Client"}),
    ("marge_periode", {}),
    ("prix_de_revient", {"produit": "VEL-001"}),
]
SENSITIVE = ("purchasePrice", "costPrice", "marge", "margin", "cout", "coût", "achat")

load_dotenv()
s = open_session(os.environ["DLEC_USER"], os.environ["DLEC_PASSWORD"], code_for(os.environ["DLEC_USER"], os.environ))
print(f"# {s.user} · groupe {s.group} · rôle {s.role}\n")
failures = 0
for name, args in CASES:
    out = call(s, name, json.dumps(args))
    data = json.loads(out)
    leak = s.role not in ("gerant", "admin") and any(k in out.lower() for k in ("marge_brute", "taux_marge", "pmp_stock", "prix_achat_fiche"))
    status = "ERREUR" if "erreur" in data else "OK"
    if status == "ERREUR" and "accès refusé par axelor" in data["erreur"].lower():
        status = "REFUSÉ (droits du rôle)"  # séparation des rôles voulue (ex. magasinier sans comptabilité)
    elif status == "ERREUR" and name in ("marge_periode", "prix_de_revient") and s.role not in ("gerant", "admin"):
        status = "REFUSÉ (réservé au gérant)"
    if leak:
        status, failures = "FUITE", failures + 1
    if status == "ERREUR":
        failures += 1
    print(f"## {name} {args} → {status}\n{json.dumps(data, ensure_ascii=False, indent=1)[:1500]}\n")
print(f"\n{failures} problème(s)")
sys.exit(1 if failures else 0)
