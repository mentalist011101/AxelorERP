"""Outils de lecture du chatbot DLEC.

Chaque outil :
- interroge Axelor avec la session de l'utilisateur (Axelor applique ses droits) ;
- ne demande que des champs autorisés : jamais de prix d'achat, de coût ni de marge,
  sauf l'outil réservé au gérant (l'API ne masque pas ces champs, c'est donc fait ici) ;
- renvoie un résumé court et lisible, pas des données brutes (moins de tokens, moins d'erreurs du LLM).
"""
from collections import defaultdict
from datetime import date, timedelta

from .session import AxelorError, UserSession

M = {
    "product": "com.axelor.apps.base.db.Product",
    "stock_line": "com.axelor.apps.stock.db.StockLocationLine",
    "move_line": "com.axelor.apps.stock.db.StockMoveLine",
    "order": "com.axelor.apps.sale.db.SaleOrder",
    "order_line": "com.axelor.apps.sale.db.SaleOrderLine",
    "invoice": "com.axelor.apps.account.db.Invoice",
    "payment": "com.axelor.apps.account.db.InvoicePayment",
    "partner": "com.axelor.apps.base.db.Partner",
}
# Valeurs des listes de sélection d'AOS 9
ORDER_STATUS = {1: "brouillon", 2: "devis finalisé", 3: "commande confirmée", 4: "terminée", 5: "annulée"}
DELIVERY_STATE = {1: "non livrée", 2: "partiellement livrée", 3: "livrée"}
INVOICING_STATE = {1: "non facturée", 2: "partiellement facturée", 3: "facturée"}
MOVE_TYPE = {1: "interne", 2: "sortie", 3: "entrée"}
MOVE_REALIZED, ORDER_CONFIRMED, ORDER_DONE = 3, 3, 4
INVOICE_SALE, INVOICE_VENTILATED, PAYMENT_VALIDATED = 3, 3, 1
INVOICE_PURCHASE, INVOICE_CANCELED = 1, 4  # iinvoice.operation.type.select, iaccount.invoice.status.select
INVOICE_STATUS = {1: "brouillon", 2: "validée", 3: "comptabilisée", 4: "annulée"}
VIRTUAL = 3

from .agent import MARGIN_ROLES as ROLES_MARGE  # noqa: E402  (même liste que la consigne du modèle)
from .agent import PURCHASE_INVOICE_ROLES as ROLES_ACHAT  # noqa: E402
LOW_STOCK = 5


def _money(x):
    return f"{float(x or 0):,.0f} FCFA".replace(",", " ")


def _num(x):
    x = float(x or 0)
    return int(x) if x.is_integer() else round(x, 2)


def _period(debut, fin):
    """Dates au format AAAA-MM-JJ ; par défaut : aujourd'hui."""
    d1 = date.fromisoformat(debut) if debut else date.today()
    d2 = date.fromisoformat(fin) if fin else d1
    if d2 < d1:
        d1, d2 = d2, d1
    return d1, d2


def _find_product(s, produit):
    """Retrouve un article par code exact, sinon par nom (contient)."""
    fields = ["code", "name", "salePrice", "productCategory.name", "unit.name", "productTypeSelect"]
    rows = s.search(M["product"], [("code", "=", produit.strip().upper())], fields, 1)
    if not rows:
        rows = s.search(M["product"], [("name", "like", produit.strip())], fields, 10)
    if not rows:
        raise AxelorError(f"Aucun article ne correspond à « {produit} ».")
    return rows


# ---------------------------------------------------------------- 1
def rechercher_article(s: UserSession, texte: str, limite: int = 10):
    """Articles dont le nom ou le code contient le texte, avec prix de vente et stock total."""
    fields = ["code", "name", "salePrice", "productCategory.name", "productTypeSelect", "sellable"]
    rows = s.search(M["product"], [("name", "like", texte)], fields, limite) or \
        s.search(M["product"], [("code", "like", texte.upper())], fields, limite)
    stock = _stock_by_product(s, [r["id"] for r in rows])
    return {"articles": [{
        "code": r.get("code"), "nom": r.get("name"), "categorie": r.get("productCategory.name"),
        "prix_vente": _money(r.get("salePrice")),
        "stock_total": None if r.get("productTypeSelect") == "service" else _num(stock.get(r["id"], 0)),
    } for r in rows], "nombre": len(rows)}


def _stock_by_product(s, product_ids, per_location=False):
    if not product_ids:
        return {}
    rows = s.search(M["stock_line"], [("product.id", "in", product_ids), ("stockLocation.typeSelect", "!=", VIRTUAL)],
                    ["product", "stockLocation.name", "currentQty", "futureQty"], 500)
    out = defaultdict(dict) if per_location else defaultdict(float)
    for r in rows:
        if r.get("stockLocation.name") is None:
            continue  # lignes de détail (par lot) : déjà comptées dans la ligne de l'emplacement
        pid = (r.get("product") or {}).get("id")
        if per_location:
            out[pid][r.get("stockLocation.name")] = {"actuel": _num(r.get("currentQty")),
                                                     "previsionnel": _num(r.get("futureQty"))}
        else:
            out[pid] += float(r.get("currentQty") or 0)
    return out


# ---------------------------------------------------------------- 2
def stock_article(s: UserSession, produit: str):
    """Stock d'un article par emplacement (Réserve, Boutique), actuel et prévisionnel."""
    rows = _find_product(s, produit)
    if len(rows) > 1:
        return {"precision_demandee": "Plusieurs articles correspondent, lequel ?",
                "choix": [f"{r.get('code')} – {r.get('name')}" for r in rows]}
    p = rows[0]
    per = _stock_by_product(s, [p["id"]], per_location=True).get(p["id"], {})
    total = sum(v["actuel"] for v in per.values())
    return {"article": f"{p.get('code')} – {p.get('name')}", "unite": p.get("unit.name"),
            "par_emplacement": per, "total": _num(total),
            "alerte": "rupture" if total <= 0 else ("stock faible" if total <= LOW_STOCK else None)}


# ---------------------------------------------------------------- 3
def articles_en_rupture(s: UserSession, seuil: int = LOW_STOCK):
    """Articles stockés dont la quantité totale est inférieure ou égale au seuil."""
    products = s.search(M["product"], [("productTypeSelect", "=", "storable"), ("sellable", "=", True)],
                        ["code", "name"], 500)
    stock = _stock_by_product(s, [p["id"] for p in products])
    low = sorted(({"code": p["code"], "nom": p["name"], "stock": _num(stock.get(p["id"], 0))}
                  for p in products if stock.get(p["id"], 0) <= seuil), key=lambda x: x["stock"])
    return {"seuil": seuil, "ruptures": [x for x in low if x["stock"] <= 0],
            "stock_faible": [x for x in low if x["stock"] > 0]}


# ---------------------------------------------------------------- 4
def mouvements_stock(s: UserSession, debut: str = None, fin: str = None, produit: str = None, sens: str = None):
    """Entrées et sorties réalisées sur une période (par défaut aujourd'hui), avec totaux par article.
    sens : 'sortie', 'entree' ou vide pour tout."""
    d1, d2 = _period(debut, fin)
    crit = [("stockMove.statusSelect", "=", MOVE_REALIZED), ("stockMove.realDate", ">=", d1.isoformat()),
            ("stockMove.realDate", "<=", d2.isoformat())]
    if produit:
        crit.append(("product.id", "=", _find_product(s, produit)[0]["id"]))
    if sens in ("sortie", "entree"):
        crit.append(("stockMove.typeSelect", "=", 2 if sens == "sortie" else 3))
    rows = s.search(M["move_line"], crit, ["product.code", "product.name", "realQty", "stockMove.stockMoveSeq",
                                           "stockMove.typeSelect", "stockMove.realDate", "stockMove.partner.fullName",
                                           "fromStockLocation.name", "toStockLocation.name"], 300,
                    sort=["-stockMove.realDate"])
    totals = defaultdict(lambda: {"entrees": 0.0, "sorties": 0.0})
    detail = []
    for r in rows:
        kind = MOVE_TYPE.get(r.get("stockMove.typeSelect"), "?")
        key = f"{r.get('product.code')} – {r.get('product.name')}"
        if kind == "sortie":
            totals[key]["sorties"] += float(r.get("realQty") or 0)
        elif kind == "entrée":
            totals[key]["entrees"] += float(r.get("realQty") or 0)
        detail.append({"date": r.get("stockMove.realDate"), "document": r.get("stockMove.stockMoveSeq"),
                       "type": kind, "article": key, "quantite": _num(r.get("realQty")),
                       "de": r.get("fromStockLocation.name"), "vers": r.get("toStockLocation.name"),
                       "tiers": r.get("stockMove.partner.fullName")})
    return {"periode": f"{d1} → {d2}",
            "totaux_par_article": {k: {kk: _num(vv) for kk, vv in v.items()} for k, v in totals.items()},
            "mouvements": detail[:40], "nombre": len(detail)}


# ---------------------------------------------------------------- 5
def ventes_du_jour(s: UserSession, jour: str = None):
    """Ventes confirmées et encaissements d'une journée (par défaut aujourd'hui) :
    total, par mode de paiement et par vendeur."""
    d, _ = _period(jour, None)
    start, end = f"{d}T00:00:00", f"{d + timedelta(days=1)}T00:00:00"
    orders = s.search(M["order"], [("confirmationDateTime", ">=", start), ("confirmationDateTime", "<", end),
                                   ("statusSelect", "in", [ORDER_CONFIRMED, ORDER_DONE])],
                      ["saleOrderSeq", "clientPartner.fullName", "exTaxTotal", "inTaxTotal",
                       "salespersonUser.name", "createdBy.name"], 500)
    by_seller = defaultdict(lambda: {"commandes": 0, "total_ttc": 0.0})
    for o in orders:
        seller = o.get("salespersonUser.name") or o.get("createdBy.name") or "?"
        by_seller[seller]["commandes"] += 1
        by_seller[seller]["total_ttc"] += float(o.get("inTaxTotal") or 0)
    payments = s.search(M["payment"], [("paymentDate", "=", d.isoformat()), ("statusSelect", "=", PAYMENT_VALIDATED),
                                       ("invoice.operationTypeSelect", "=", INVOICE_SALE)],
                        ["amount", "paymentMode.name"], 500)
    by_mode = defaultdict(float)
    for p in payments:
        by_mode[p.get("paymentMode.name") or "?"] += float(p.get("amount") or 0)
    return {
        "jour": str(d), "nombre_commandes": len(orders),
        "total_ht": _money(sum(float(o.get("exTaxTotal") or 0) for o in orders)),
        "total_ttc": _money(sum(float(o.get("inTaxTotal") or 0) for o in orders)),
        "par_vendeur": {k: {"commandes": v["commandes"], "total_ttc": _money(v["total_ttc"])} for k, v in by_seller.items()},
        "encaisse_par_mode": {k: _money(v) for k, v in by_mode.items()},
        "total_encaisse": _money(sum(by_mode.values())),
        "commandes": [f"{o.get('saleOrderSeq')} · {o.get('clientPartner.fullName')} · {_money(o.get('inTaxTotal'))}"
                      for o in orders[:20]],
    }


# ---------------------------------------------------------------- 6
def meilleures_ventes(s: UserSession, debut: str = None, fin: str = None, limite: int = 5):
    """Articles les plus vendus (quantité et chiffre d'affaires HT) sur une période ; par défaut le mois en cours."""
    if not debut:
        debut = date.today().replace(day=1).isoformat()
    d1, d2 = _period(debut, fin or date.today().isoformat())
    rows = s.search(M["order_line"], [("saleOrder.statusSelect", "in", [ORDER_CONFIRMED, ORDER_DONE]),
                                      ("saleOrder.confirmationDateTime", ">=", f"{d1}T00:00:00"),
                                      ("saleOrder.confirmationDateTime", "<", f"{d2 + timedelta(days=1)}T00:00:00")],
                    ["product.code", "productName", "qty", "exTaxTotal"], 2000)
    agg = defaultdict(lambda: {"quantite": 0.0, "ca_ht": 0.0})
    for r in rows:
        key = f"{r.get('product.code') or ''} – {r.get('productName')}"
        agg[key]["quantite"] += float(r.get("qty") or 0)
        agg[key]["ca_ht"] += float(r.get("exTaxTotal") or 0)
    top = sorted(agg.items(), key=lambda kv: -kv[1]["ca_ht"])[:limite]
    return {"periode": f"{d1} → {d2}",
            "classement": [{"article": k, "quantite": _num(v["quantite"]), "ca_ht": _money(v["ca_ht"])} for k, v in top]}


# ---------------------------------------------------------------- 7
def detail_commande(s: UserSession, numero: str):
    """État d'une commande ou d'un devis (ex. DV260003) : client, lignes, totaux, livraison, facturation."""
    rows = s.search(M["order"], [("saleOrderSeq", "=", numero.strip().upper())],
                    ["saleOrderSeq", "clientPartner.fullName", "statusSelect", "deliveryState", "invoicingState",
                     "exTaxTotal", "taxTotal", "inTaxTotal", "amountInvoiced", "creationDate",
                     "confirmationDateTime", "salespersonUser.name"], 1)
    if not rows:
        raise AxelorError(f"Aucune commande ou devis n° {numero}.")
    o = rows[0]
    lines = s.search(M["order_line"], [("saleOrder.id", "=", o["id"])],
                     ["productName", "product.code", "qty", "price", "inTaxTotal"], 100)
    return {"numero": o.get("saleOrderSeq"), "client": o.get("clientPartner.fullName"),
            "statut": ORDER_STATUS.get(o.get("statusSelect")), "livraison": DELIVERY_STATE.get(o.get("deliveryState")),
            "facturation": INVOICING_STATE.get(o.get("invoicingState")), "vendeur": o.get("salespersonUser.name"),
            "date": o.get("creationDate"), "confirmee_le": o.get("confirmationDateTime"),
            "lignes": [f"{_num(l.get('qty'))} × {l.get('productName')} à {_money(l.get('price'))} HT "
                       f"= {_money(l.get('inTaxTotal'))} TTC" for l in lines],
            "total_ht": _money(o.get("exTaxTotal")), "tva": _money(o.get("taxTotal")),
            "total_ttc": _money(o.get("inTaxTotal")), "deja_facture": _money(o.get("amountInvoiced"))}


# ---------------------------------------------------------------- 8
def factures_impayees(s: UserSession, client: str = None):
    """Factures clients validées dont il reste un montant à payer, les plus anciennes d'abord."""
    crit = [("operationTypeSelect", "=", INVOICE_SALE), ("statusSelect", "=", INVOICE_VENTILATED),
            ("amountRemaining", ">", 0)]
    if client:
        crit.append(("partner.fullName", "like", client))
    rows = s.search(M["invoice"], crit, ["invoiceId", "partner.fullName", "inTaxTotal", "amountRemaining",
                                         "invoiceDate", "dueDate", "saleOrder.saleOrderSeq"], 200,
                    sort=["dueDate"])
    today = date.today()
    out = []
    for r in rows:
        due = r.get("dueDate")
        late = (today - date.fromisoformat(due)).days if due else None
        out.append({"facture": r.get("invoiceId"), "client": r.get("partner.fullName"),
                    "commande": r.get("saleOrder.saleOrderSeq"), "total": _money(r.get("inTaxTotal")),
                    "reste_a_payer": _money(r.get("amountRemaining")), "echeance": due,
                    "retard_jours": late if late and late > 0 else 0})
    return {"factures": out, "nombre": len(out),
            "total_du": _money(sum(float(r.get("amountRemaining") or 0) for r in rows))}


# ---------------------------------------------------------------- 9
def rechercher_client(s: UserSession, texte: str):
    """Clients dont le nom contient le texte, avec téléphone et ville."""
    rows = s.search(M["partner"], [("isCustomer", "=", True), ("fullName", "like", texte)],
                    ["partnerSeq", "fullName", "mobilePhone", "fixedPhone", "mainAddress.townName"], 20)
    return {"clients": [{"code": r.get("partnerSeq"), "nom": r.get("fullName"),
                         "telephone": r.get("mobilePhone") or r.get("fixedPhone"),
                         "ville": r.get("mainAddress.townName")} for r in rows], "nombre": len(rows)}


# ---------------------------------------------------------------- 10
def marge_periode(s: UserSession, debut: str = None, fin: str = None):
    """Chiffre d'affaires, coût et marge brute des commandes confirmées. Réservé au gérant."""
    if s.role not in ROLES_MARGE:
        raise AxelorError("Information réservée au gérant.")
    if not debut:
        debut = date.today().replace(day=1).isoformat()
    d1, d2 = _period(debut, fin or date.today().isoformat())
    rows = s.search(M["order"], [("statusSelect", "in", [ORDER_CONFIRMED, ORDER_DONE]),
                                 ("confirmationDateTime", ">=", f"{d1}T00:00:00"),
                                 ("confirmationDateTime", "<", f"{d2 + timedelta(days=1)}T00:00:00")],
                    ["exTaxTotal", "totalGrossMargin", "totalCostPrice"], 2000)
    ca = sum(float(r.get("exTaxTotal") or 0) for r in rows)
    marge = sum(float(r.get("totalGrossMargin") or 0) for r in rows)
    return {"periode": f"{d1} → {d2}", "commandes": len(rows), "ca_ht": _money(ca),
            "marge_brute": _money(marge), "taux_marge": f"{(marge / ca * 100):.1f} %" if ca else None}



# ---------------------------------------------------------------- 11
def prix_de_revient(s: UserSession, produit: str):
    """Prix de revient d'un article : prix d'achat de la fiche, coût moyen pondéré (PMP) du stock,
    prix de vente HT et marge unitaire. Réservé au gérant."""
    if s.role not in ROLES_MARGE:
        raise AxelorError("Le prix de revient est réservé au gérant.")
    rows = _find_product(s, produit)
    if len(rows) > 1:
        return {"precision_demandee": "Plusieurs articles correspondent, lequel ?",
                "choix": [f"{r.get('code')} – {r.get('name')}" for r in rows]}
    p = rows[0]
    fiche = s.search(M["product"], [("id", "=", p["id"])], ["purchasePrice", "salePrice"], 1)
    fiche = fiche[0] if fiche else {}
    lines = s.search(M["stock_line"], [("product.id", "=", p["id"]), ("stockLocation.typeSelect", "!=", VIRTUAL)],
                     ["stockLocation.name", "currentQty", "avgPrice"], 100)
    qty = val = 0.0
    for ln in lines:
        if ln.get("stockLocation.name") is None:
            continue  # lignes de détail (par lot) : déjà comptées dans la ligne de l'emplacement
        q = float(ln.get("currentQty") or 0)
        if q > 0:
            qty += q
            val += q * float(ln.get("avgPrice") or 0)
    pmp = val / qty if qty else None
    vente = float(fiche.get("salePrice") or p.get("salePrice") or 0)
    achat = float(fiche.get("purchasePrice") or 0)
    base = pmp if pmp else achat
    out = {"article": f"{p.get('code')} – {p.get('name')}",
           "prix_vente_ht": _money(vente),
           "prix_achat_fiche_ht": _money(achat) if achat else None,
           "pmp_stock": _money(pmp) if pmp else None,
           "stock_valorise": _num(qty)}
    if base and vente:
        out["marge_unitaire_ht"] = _money(vente - base)
        out["taux_marge"] = f"{(vente - base) / vente * 100:.1f} %"
        out["calcul_sur"] = "PMP du stock" if pmp else "prix d'achat de la fiche (pas de stock valorisé)"
    return out

# ---------------------------------------------------------------- 12
def _own_company(s):
    from .ecriture import _company  # import tardif : ecriture importe déjà ce module
    return ("companySet.id", "=", _company(s)["id"])


def rechercher_fournisseur(s: UserSession, texte: str = None):
    """Fournisseurs de la société dont le nom contient le texte (sans texte : tous), avec leur code."""
    crit = [("isSupplier", "=", True), _own_company(s)]
    if texte:
        crit.append(("fullName", "like", texte.strip()))
    rows = s.search(M["partner"], crit, ["partnerSeq", "fullName", "name", "mobilePhone", "fixedPhone"], 50)
    return {"fournisseurs": [{"code": r.get("partnerSeq"), "nom": r.get("name") or r.get("fullName"),
                              "telephone": r.get("mobilePhone") or r.get("fixedPhone")} for r in rows],
            "nombre": len(rows)}


# ---------------------------------------------------------------- 13
def factures_fournisseur(s: UserSession, fournisseur: str, limite: int = 20):
    """Factures d'achat déjà saisies pour un fournisseur (nom ou code) : numéro du fournisseur, date, statut.
    Sert à repérer un doublon avant d'en saisir une. Les montants ne sont montrés qu'au gérant et à la compta."""
    from .ecriture import _supplier
    sup = _supplier(s, fournisseur)
    if "precision_demandee" in sup:
        return sup
    rows = s.search(M["invoice"], [("operationTypeSelect", "=", INVOICE_PURCHASE), ("partner.id", "=", sup["id"]),
                                   ("statusSelect", "!=", INVOICE_CANCELED)],
                    ["supplierInvoiceNb", "invoiceId", "originDate", "statusSelect", "inTaxTotal",
                     "purchaseOrder.purchaseOrderSeq"], limite, sort=["-id"])
    montre = s.role in ROLES_ACHAT
    return {"fournisseur": sup.get("name") or sup.get("fullName"), "nombre": len(rows), "factures": [{
        "numero_fournisseur": r.get("supplierInvoiceNb"), "facture": r.get("invoiceId") or "brouillon",
        "date": r.get("originDate"), "statut": INVOICE_STATUS.get(r.get("statusSelect"), r.get("statusSelect")),
        "commande": r.get("purchaseOrder.purchaseOrderSeq"),
        **({"total_ttc": _money(r.get("inTaxTotal"))} if montre else {}),
    } for r in rows]}


OUTILS = [rechercher_article, stock_article, articles_en_rupture, mouvements_stock, ventes_du_jour,
          meilleures_ventes, detail_commande, factures_impayees, rechercher_client, marge_periode,
          prix_de_revient, rechercher_fournisseur, factures_fournisseur]
