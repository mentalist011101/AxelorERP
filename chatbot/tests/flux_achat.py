"""Test T4 sans LLM : un achat complet par l'API, avec le compte du gérant.

  python tests/flux_achat.py
Commande fournisseur 5 × VEL-001 (Fournisseur local) → demandée → validée (la réception est créée)
→ réception réalisée (Réserve +5) → facture fournisseur → validée et comptabilisée → payée en espèces.
Compte : GERANT_USER / GERANT_PASSWORD (chatbot/.env), sinon gerant et GERANT_PASSWORD d'axelor_scripts/.env.
Crée de vrais documents (CF, BR, FF, paiement).

Valeurs que l'interface demande et que l'API doit fournir :
- la quantité après le choix de l'article (l'action de l'article la remet à 1) ;
- le recalcul des totaux (action-purchase-order-method-compute, sinon commande à 0) ;
- operationSelect « 1 » en texte dans l'assistant de facturation (sa condition compare à "1") ;
- le numéro et la date de la facture du fournisseur (supplierInvoiceNb, originDate), demandés par
  une fenêtre avant la comptabilisation.
"""
import json
import os
import sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import dotenv_values, load_dotenv  # noqa: E402

from dlec_tools import ecriture as E  # noqa: E402
from dlec_tools.session import open_session  # noqa: E402

load_dotenv()
HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PO, POL = "com.axelor.apps.purchase.db.PurchaseOrder", "com.axelor.apps.purchase.db.PurchaseOrderLine"
ARTICLE, QTY = os.environ.get("TEST_ARTICLE", "VEL-001"), float(os.environ.get("TEST_QTY", "5"))
SUPPLIER = os.environ.get("TEST_SUPPLIER", "Fournisseur local")
PAY_MODE = os.environ.get("TEST_PAY_MODE", "DEC_ESP")

user = os.environ.get("GERANT_USER", "gerant")
pwd = os.environ.get("GERANT_PASSWORD") or dotenv_values(os.path.join(HERE, "axelor_scripts", ".env")).get("GERANT_PASSWORD")
g = open_session(user, pwd)
print(f"# compte : {g.user['login']} ({g.role})")

co = E._company(g)
sup = g.search(E.M["partner"], [("isSupplier", "=", True), ("name", "=", SUPPLIER), E._own(g, "companySet.id")],
               ["fullName"], 1)[0]
prod = g.search("com.axelor.apps.base.db.Product", [("code", "=", ARTICLE), ("dtype", "=", "Product")],
                ["name", "code"], 1)[0]

# 1. commande fournisseur (valeurs du formulaire neuf, fournisseur, ligne, totaux)
ctx = {k: v for k, v in E._values(g.action("action-group-purchase-order-on-new-actions", PO, {})).items()
       if not k.startswith("$")}
ctx.update({"company": {"id": co["id"]}, "supplierPartner": {"id": sup["id"]}, "purchaseOrderLineList": []})
ctx.update(E._values(g.action("action-group-purchase-order-partner-onchange", PO, {**ctx, "_source": "supplierPartner"})))
line = {"product": {"id": prod["id"]}, "qty": QTY, "productName": prod["name"], "_parent": {**ctx, "_model": PO}}
line.update(E._values(g.action("action-group-purchase-purchase-orderline-product-onchange", POL,
                               {**line, "_source": "product"})))
line["qty"] = QTY  # l'action de l'article remet la quantité à 1
line.update(E._values(g.action("action-group-purchase-purchase-orderline-qty-onchange", POL, {**line, "_source": "qty"})))
ctx["purchaseOrderLineList"] = [{k: v for k, v in line.items() if k != "_parent"}]
ctx.update(E._values(g.action("action-purchase-order-method-compute", PO, {**ctx, "_source": "purchaseOrderLineList"})))
po_id = g.save(PO, E._clean(ctx))["id"]

# 2. demandée puis validée : la réception est générée automatiquement (supplierStockMoveGenerationAuto)
E._button(g, PO, po_id, "action-purchase-order-method-requested", "requestedBtn")
E._button(g, PO, po_id, "action-group-purchase-order-on-validate-actions", "validateBtn")
o = g.read(PO, po_id)
print(f"commande {o.get('purchaseOrderSeq')} : {QTY:g} × {ARTICLE}, {o.get('exTaxTotal')} HT, {o.get('inTaxTotal')} TTC")

# 3. réception
mv = g.search(E.M["move"], [("origin", "=", o["purchaseOrderSeq"]), ("statusSelect", "=", 2), E._own(g)],
              ["stockMoveSeq"], 1)
print("réception :", json.dumps(E.realiser_livraison(g, mv[0]["stockMoveSeq"], confirmer=True), ensure_ascii=False))

# 4. facture fournisseur (assistant de facturation : tout facturer)
wiz = {**g.read(PO, po_id), "_viewName": "purchase-order-invoicing-wizard-form", "_viewType": "form"}
for k, v in E._values(g.action("action-group-purchase-order-invoicing-wizard-onload", PO, wiz)).items():
    wiz[k.lstrip("$")] = v
wiz.update({"operationSelect": "1", "amountToInvoice": str(wiz.get("amountToInvoice") or "0"),
            "_signal": "createInvoiceBtn", "_source": "createInvoiceBtn"})
E._values(g.action("action-group-purchase-order-invoicing-wizard-generate", PO, wiz))
inv = g.search(E.M["invoice"], [("purchaseOrder.id", "=", po_id)], ["id", "version"], 1, sort=["-id"])[0]

# 5. numéro et date de la facture du fournisseur, puis validation, comptabilisation et paiement
g.save(E.M["invoice"], {"id": inv["id"], "version": inv["version"],
                        "supplierInvoiceNb": os.environ.get("TEST_SUPPLIER_INVOICE", f"{o['purchaseOrderSeq']}-F"),
                        "originDate": date.today().isoformat()})
v = E.valider_facture(g, f"#{inv['id']}", confirmer=True)
print("facture :", json.dumps(v, ensure_ascii=False))
p = E.enregistrer_paiement(g, facture=v["facture"], mode=PAY_MODE, confirmer=True)
print("paiement :", json.dumps(p, ensure_ascii=False))
print(f"\nAchat {o['purchaseOrderSeq']} terminé.")
