"""Tests SANS Axelor des outils de facture fournisseur (rechercher_fournisseur, factures_fournisseur,
creer_facture_fournisseur) : une fausse session remplace l'API REST et enregistre chaque appel.

  python tests/test_factures_fournisseur.py      (ou : python -m pytest -q tests/test_factures_fournisseur.py)

Ils vérifient la logique des outils (droits, aperçu sans écriture, doublon, choix de la commande, ordre des
actions rejouées). Ils ne prouvent pas qu'Axelor accepte ces actions : pour cela, lancer
tests/flux_facture_fournisseur.py sur une base de TEST.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dlec_tools import ecriture as E  # noqa: E402
from dlec_tools import lecture as L  # noqa: E402
from dlec_tools.registry import ConfirmationGuard  # noqa: E402
from dlec_tools.session import AxelorError  # noqa: E402

PO, POL, INV, PARTNER, PRODUCT = E.PO, E.POL, E.M["invoice"], E.M["partner"], E.M["product"]
FOURNISSEUR = {"id": 7, "fullName": "F0007 - Fournisseur test", "name": "Fournisseur test", "partnerSeq": "F0007"}
ARTICLE = {"id": 11, "code": "ART-001", "name": "Article de test", "salePrice": 1000}
LIGNES = json.dumps([{"article": "ART-001", "quantite": 5, "prix_unitaire_ht": 800}])


class FausseSession:
    def __init__(self, role="compta", factures=(), commandes=(), lignes_commande=()):
        self.role, self.user, self.username = role, {"login": "test", "name": "Test"}, "test"
        self._company = {"id": 1, "name": "Société test"}
        self.factures, self.commandes, self.lignes_commande = list(factures), list(commandes), list(lignes_commande)
        self.actions, self.saves = [], []

    def search(self, model, criteria=(), fields=(), limit=50, sort=None, offset=0):
        crit = {f: (op, v) for f, op, v in criteria}
        if model == PARTNER:
            if "partnerSeq" in crit:
                return [FOURNISSEUR] if crit["partnerSeq"][1] == FOURNISSEUR["partnerSeq"] else []
            texte = crit.get("fullName", ("like", ""))[1].lower()
            return [FOURNISSEUR] if texte in FOURNISSEUR["fullName"].lower() else []
        if model == PRODUCT:
            return [ARTICLE] if crit.get("code", (None, None))[1] == ARTICLE["code"] else []
        if model == INV:
            rows = self.factures
            if "supplierInvoiceNb" in crit:
                rows = [f for f in rows if f.get("supplierInvoiceNb") == crit["supplierInvoiceNb"][1]]
            if "purchaseOrder.id" in crit:
                rows = [f for f in rows if f.get("purchaseOrder.id") == crit["purchaseOrder.id"][1]]
            return rows[:limit]
        if model == PO:
            if "purchaseOrderSeq" in crit:
                return [c for c in self.commandes if c["purchaseOrderSeq"] == crit["purchaseOrderSeq"][1]]
            return list(self.commandes)
        if model == POL:
            return list(self.lignes_commande)
        return []

    def action(self, name, model, context):
        self.actions.append(name)
        return []

    def save(self, model, data):
        self.saves.append((model, data))
        if model == INV:
            return {"id": data["id"]}
        return {"id": 50}

    def read(self, model, record_id):
        if model == PO:
            return {"id": record_id, "version": 0, "statusSelect": 3, "purchaseOrderSeq": "CF0050"}
        if model == INV:
            return {"id": record_id, "version": 1, "invoiceId": None, "exTaxTotal": 4000, "inTaxTotal": 4770}
        return {"id": record_id, "version": 0}


class FausseSessionApresFacturation(FausseSession):
    """Après l'assistant « Facturer », la facture liée à la commande existe."""

    def action(self, name, model, context):
        if name == "action-group-purchase-order-invoicing-wizard-generate":
            self.factures.append({"id": 90, "version": 0, "purchaseOrder.id": 50})
        return super().action(name, model, context)


def args(**kw):
    return {"fournisseur": "Fournisseur test", "numero": "F-204", "date_facture": "2026-12-20", "lignes": LIGNES,
            **kw}


def leve(fn, *a, **kw):
    try:
        fn(*a, **kw)
    except AxelorError as e:
        return str(e)
    raise AssertionError("AxelorError attendue")


def test_reserve_au_gerant_et_a_la_compta():
    assert "réservée" in leve(E.creer_facture_fournisseur, FausseSession(role="vendeur"), **args())


def test_apercu_n_ecrit_rien():
    s = FausseSession()
    r = E.creer_facture_fournisseur(s, **args(commande="aucune", total_ttc_document=4770))
    assert r["a_confirmer"] and not s.saves and not s.actions
    assert any("commande fournisseur sera créée" in d for d in r["details"])


def test_doublon_refuse():
    s = FausseSession(factures=[{"id": 3, "supplierInvoiceNb": "F-204", "invoiceId": "FF0003"}])
    assert "déjà saisie" in leve(E.creer_facture_fournisseur, s, **args())


def test_date_future_refusee():
    assert "futur" in leve(E.creer_facture_fournisseur, FausseSession(), **args(date_facture="2999-01-01"))


def test_commande_en_cours_demande_laquelle():
    s = FausseSession(commandes=[{"id": 40, "purchaseOrderSeq": "CF0040", "statusSelect": 3}])
    r = E.creer_facture_fournisseur(s, **args())
    assert r["parametre"] == "commande" and r["choix"] == ["CF0040", "aucune"]


def test_commande_aux_prix_differents_refusee():
    s = FausseSession(commandes=[{"id": 40, "purchaseOrderSeq": "CF0040", "statusSelect": 3, "supplierPartner.id": 7}],
                      lignes_commande=[{"product.id": 11, "product.code": "ART-001", "qty": 5, "price": 750}])
    assert "prix" in leve(E.creer_facture_fournisseur, s, **args(commande="CF0040"))


def test_confirmation_cree_commande_puis_facture_brouillon():
    s = FausseSessionApresFacturation()
    r = E.creer_facture_fournisseur(s, **args(commande="aucune", total_ttc_document=4770, confirmer=True))
    ordre = [a for a in s.actions if a in (
        "action-group-purchase-purchase-orderline-qty-onchange", "action-group-purchase-purchase-orderline-price-onchange",
        "action-purchase-order-method-requested", "action-group-purchase-order-on-validate-actions",
        "action-group-purchase-order-invoicing-wizard-generate")]
    assert ordre == ["action-group-purchase-purchase-orderline-qty-onchange",
                     "action-group-purchase-purchase-orderline-price-onchange",
                     "action-purchase-order-method-requested", "action-group-purchase-order-on-validate-actions",
                     "action-group-purchase-order-invoicing-wizard-generate"]
    ligne = s.saves[0][1]["purchaseOrderLineList"][0]
    assert s.saves[0][0] == PO and ligne["price"] == 800 and ligne["qty"] == 5
    assert s.saves[-1] == (INV, {"id": 90, "version": 0, "supplierInvoiceNb": "F-204", "originDate": "2026-12-20"})
    assert r["fait"] and r["statut"] == "brouillon" and "attention" not in r


def test_garde_refuse_confirmer_sans_apercu_montre_avant():
    g = ConfirmationGuard()
    g.new_turn()
    out = json.loads(g.call(FausseSession(), "creer_facture_fournisseur", json.dumps(args(commande="aucune", confirmer=True))))
    assert "non_execute" in out


def test_montants_caches_aux_autres_roles():
    fact = [{"id": 3, "supplierInvoiceNb": "F-100", "invoiceId": "FF0003", "statusSelect": 3, "inTaxTotal": 4770}]
    assert "total_ttc" in L.factures_fournisseur(FausseSession(factures=fact), "F0007")["factures"][0]
    assert "total_ttc" not in L.factures_fournisseur(FausseSession(role="magasinier", factures=fact), "F0007")["factures"][0]


def test_rechercher_fournisseur():
    r = L.rechercher_fournisseur(FausseSession(), "fournisseur")
    assert r["fournisseurs"][0]["code"] == "F0007"


if __name__ == "__main__":
    for nom, fn in list(globals().items()):
        if nom.startswith("test_"):
            fn()
            print("ok", nom)
