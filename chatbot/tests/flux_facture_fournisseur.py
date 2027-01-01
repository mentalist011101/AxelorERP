"""Test sans LLM, sur une base Axelor de TEST : saisie d'une facture fournisseur par creer_facture_fournisseur.

  python tests/flux_facture_fournisseur.py

Compte : GERANT_USER / GERANT_PASSWORD (chatbot/.env), sinon gerant et GERANT_PASSWORD d'axelor_scripts/.env.
Crée de vrais documents (une commande fournisseur validée, sa réception prévue, une facture brouillon) :
jamais sur la base de production de DLEC.
Vérifie : aperçu sans écriture, facture brouillon avec le numéro et la date du fournisseur, prix de la facture
repris sur la commande, doublon refusé au second passage.
"""
import json
import os
import sys
import time
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import dotenv_values, load_dotenv  # noqa: E402

from dlec_tools import ecriture as E  # noqa: E402
from dlec_tools import lecture as L  # noqa: E402
from dlec_tools.session import AxelorError, open_session  # noqa: E402

load_dotenv()
HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARTICLE, QTY = os.environ.get("TEST_ARTICLE", "VEL-001"), float(os.environ.get("TEST_QTY", "3"))
PRIX = float(os.environ.get("TEST_PRIX", "41000"))
SUPPLIER = os.environ.get("TEST_SUPPLIER", "Fournisseur local")
NUMERO = os.environ.get("TEST_SUPPLIER_INVOICE", f"TEST-{int(time.time())}")

user = os.environ.get("GERANT_USER", "gerant")
pwd = os.environ.get("GERANT_PASSWORD") or dotenv_values(os.path.join(HERE, "axelor_scripts", ".env")).get("GERANT_PASSWORD")
g = open_session(user, pwd)
print(f"# compte : {g.user['login']} ({g.role})")

print("fournisseurs :", json.dumps(L.rechercher_fournisseur(g, SUPPLIER), ensure_ascii=False))
args = {"fournisseur": SUPPLIER, "numero": NUMERO, "date_facture": date.today().isoformat(),
        "lignes": json.dumps([{"article": ARTICLE, "quantite": QTY, "prix_unitaire_ht": PRIX}]), "commande": "aucune"}
apercu = E.creer_facture_fournisseur(g, **args)
print("aperçu :", json.dumps(apercu, ensure_ascii=False))
assert apercu.get("a_confirmer"), "l'aperçu aurait dû être renvoyé"
assert not L.factures_fournisseur(g, SUPPLIER)["factures"] or all(
    f["numero_fournisseur"] != NUMERO for f in L.factures_fournisseur(g, SUPPLIER)["factures"]), "l'aperçu a écrit"

fait = E.creer_facture_fournisseur(g, **args, confirmer=True)
print("facture :", json.dumps(fait, ensure_ascii=False))
inv_id = int(fait["suite"].split("#")[1])
inv = g.read(E.M["invoice"], inv_id)
assert inv.get("operationTypeSelect") == E.INVOICE_PURCHASE, "ce n'est pas une facture d'achat"
assert inv.get("statusSelect") == 1, "la facture devrait être en brouillon"
assert inv.get("supplierInvoiceNb") == NUMERO and inv.get("originDate") == args["date_facture"]
assert abs(float(inv.get("exTaxTotal") or 0) - QTY * PRIX) <= 1, f"total HT {inv.get('exTaxTotal')} ≠ {QTY * PRIX}"

try:
    E.creer_facture_fournisseur(g, **args)
    raise SystemExit("ÉCHEC : le doublon n'a pas été refusé")
except AxelorError as e:
    print("doublon refusé :", e)
print(f"\nFacture fournisseur {NUMERO} saisie en brouillon ({fait['commande']}). "
      "À valider ou supprimer dans Axelor (base de test).")
