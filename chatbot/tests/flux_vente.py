"""Test des outils d'écriture sans LLM : une vente complète, comme le chatbot l'enchaînerait.

  python tests/flux_vente.py
Comptes lus dans .env : VENDEUR_USER / VENDEUR_PASSWORD et CAISSE_USER / CAISSE_PASSWORD.
Crée de vrais documents (devis, livraison, facture, paiement) sur un article peu cher.
Chaque outil est d'abord appelé sans confirmer (aperçu), puis avec confirmer=true.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv  # noqa: E402

from dlec_tools.registry import call  # noqa: E402
from dlec_tools.session import open_session  # noqa: E402
from dlec_tools.totp import code_for  # noqa: E402

load_dotenv()
ARTICLE = os.environ.get("TEST_ARTICLE", "VEL-002:1")
CLIENT = os.environ.get("TEST_CLIENT", "Client comptoir")


def step(s, tool, **args):
    for confirm in (False, True):
        out = json.loads(call(s, tool, json.dumps({**args, "confirmer": confirm})))
        print(f"\n## {tool} {'(confirmé)' if confirm else '(aperçu)'}\n{json.dumps(out, ensure_ascii=False, indent=1)}")
        if "erreur" in out:
            sys.exit(f"\nArrêt sur {tool} : {out['erreur']}")
    return out


vendeur = open_session(os.environ["VENDEUR_USER"], os.environ["VENDEUR_PASSWORD"], code_for(os.environ["VENDEUR_USER"], os.environ))
caisse = open_session(os.environ["CAISSE_USER"], os.environ["CAISSE_PASSWORD"], code_for(os.environ["CAISSE_USER"], os.environ))
print(f"# vendeur : {vendeur.role} · caisse : {caisse.role}")

devis = step(vendeur, "creer_devis", client=CLIENT, articles=ARTICLE)
num = devis["devis"].split()[0]
cmd = step(vendeur, "confirmer_commande", numero=num)
dv = cmd["commande"]
step(vendeur, "realiser_livraison", numero=dv)
step(vendeur, "generer_facture", numero=dv)
step(caisse, "valider_facture", numero=dv)
step(caisse, "enregistrer_paiement", facture=dv, mode="mtn")
print(f"\nVente {dv} terminée.")
