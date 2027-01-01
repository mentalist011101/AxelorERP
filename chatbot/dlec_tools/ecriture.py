"""Outils d'écriture du chatbot DLEC, construits sur le relevé des actions de l'interface
(docs/releve_actions.md) : on rejoue les mêmes actions Axelor que les boutons, pour que les
calculs métier (prix, TVA, totaux, séquences, stock, écritures) soient faits par Axelor.

Tous les outils fonctionnent en deux temps :
- sans `confirmer` : ils décrivent ce qui va être fait, sans rien écrire ;
- avec `confirmer=true` : ils exécutent. Le LLM ne doit le faire qu'après l'accord explicite de l'utilisateur.
Les droits sont ceux de l'utilisateur connecté : Axelor refuse ce que son rôle ne permet pas.
"""
import json
import os
import re
from datetime import date

from .lecture import M as ML, _find_product, _money, _num
from .session import AxelorError, UserSession
from .agent import CASH_ROLES  # même liste que la consigne du modèle

M = {
    **ML,
    "company": "com.axelor.apps.base.db.Company",
    "location": "com.axelor.apps.stock.db.StockLocation",
    "move": "com.axelor.apps.stock.db.StockMove",
    "payment_mode": "com.axelor.apps.account.db.PaymentMode",
    "country": "com.axelor.apps.base.db.Country",
    "city": "com.axelor.apps.base.db.City",
    "address": "com.axelor.apps.base.db.Address",
    "partner_address": "com.axelor.apps.base.db.PartnerAddress",
}
# condition de paiement des nouveaux clients (comme partner_defaults.payment_condition des scripts)
PAYMENT_CONDITION = os.environ.get("DLEC_PAYMENT_CONDITION", "IMM")
VAT = 0.1925
PAYMENT_MODES = {"especes": "ESPECES", "espèces": "ESPECES", "cash": "ESPECES",
                 "mtn": "MTN MOMO", "momo": "MTN MOMO", "mtn momo": "MTN MOMO",
                 "orange": "ORANGE MONEY", "orange money": "ORANGE MONEY", "om": "ORANGE MONEY"}


# ------------------------------------------------------------------ mécanique commune
def _preview(resume, details=None):
    return {"a_confirmer": True, "resume": resume, "details": details or [],
            "instruction": "APERÇU SEULEMENT : rien n'est encore fait, ne dis pas que c'est fait. "
                           "Montre ce résumé à l'utilisateur et demande-lui de confirmer. "
                           "Rappelle ensuite cet outil avec les mêmes paramètres et confirmer=true."}


def _clean(d, depth=0):
    """Prépare une fiche pour l'enregistrement : retire les clés techniques ($…, _…) et réduit chaque
    objet lié existant à {"id"}. Envoyé complet avec sa version, Axelor le traite comme une mise à jour
    de cet objet (devise, utilisateur, taxe…) et la refuse au rôle qui n'a pas le droit d'écrire dessus.
    Seuls les éléments des listes de la fiche elle-même (lignes de devis, échéances…) gardent leurs champs."""
    if isinstance(d, dict):
        if depth and d.get("id") and not d.get("_child"):
            return {"id": d["id"]}
        return {k: _clean(v, depth + 1) for k, v in d.items() if not k.startswith(("$", "_"))}
    if isinstance(d, list):
        if depth == 1:  # liste de la fiche : ses éléments sont des enfants à enregistrer avec leurs champs
            return [_clean({**x, "_child": True}, depth) if isinstance(x, dict) else x for x in d]
        return [_clean(x, depth) for x in d]
    return d


def _values(items):
    out = {}
    for it in items:
        if isinstance(it, dict):
            if it.get("error"):
                raise AxelorError(re.sub(r"<[^>]+>", " ", str(it["error"])).strip())
            out.update(it.get("values") or {})
    return out


def _button(s: UserSession, model, rec_id, action, signal, extra=None, max_steps=15):
    """Rejoue un bouton de l'interface : action, enregistrement demandé (save), actions en attente (pending),
    relecture (reload). Renvoie les messages d'information d'Axelor."""
    extra = extra or {}

    def context():
        return {**s.read(model, rec_id), **extra, "_signal": signal, "_source": signal}

    ctx, name, messages = context(), action, []
    for _ in range(max_steps):
        items = s.action(name, model, ctx)
        values, pending, save, reload = _values(items), None, False, False
        for it in items:
            if not isinstance(it, dict):
                continue
            for k in ("info", "flash", "notify", "alert"):
                if it.get(k):
                    m = it[k].get("message", it[k]) if isinstance(it[k], dict) else it[k]
                    messages.append(re.sub(r"<[^>]+>", " ", str(m)).strip())
            save = save or bool(it.get("save"))
            reload = reload or bool(it.get("reload"))
            pending = it.get("pending") or pending
        ctx.update(values)
        if save:
            cur = s.read(model, rec_id)
            s.save(model, _clean({"id": rec_id, "version": cur.get("version"), **values}))
            ctx = context()
        elif reload:
            ctx = context()
        if not pending:
            return messages
        name = pending
    raise AxelorError(f"L'action {action} ne s'est pas terminée.")


def _company(s):
    """Société active de l'utilisateur connecté (fiche utilisateur) : tout ce qu'il crée y est rattaché."""
    if getattr(s, "_company", None):
        return s._company
    rows = s.search("com.axelor.auth.db.User", [("code", "=", s.user.get("login") or s.username)],
                    ["activeCompany"], 1)
    company = (rows[0].get("activeCompany") if rows else None) or {}
    if not company.get("id"):
        raise AxelorError("Aucune société active sur ton compte : demande à l'administrateur de la définir.")
    s._company = {"id": company["id"], "name": company.get("name")}
    return s._company


def _own(s, field="company.id"):
    """Critère « de ma société » : les numéros (DV, BL, FC) ne sont uniques que dans une société."""
    return (field, "=", _company(s)["id"])


def _shop(s, company):
    """Emplacement de la boutique de la société : son emplacement d'enlèvement par défaut
    (StockConfig.pickupDefaultStockLocation), d'où partent les ventes au comptoir."""
    rows = s.search("com.axelor.apps.stock.db.StockConfig", [("company.id", "=", company["id"])],
                    ["pickupDefaultStockLocation"], 1)
    loc = (rows[0].get("pickupDefaultStockLocation") if rows else None) or {}
    if not loc.get("id"):
        raise AxelorError(f"Pas d'emplacement boutique configuré pour {company['name']} (configuration Stock).")
    return loc


def _client(s, client):
    rows = s.search(M["partner"], [("isCustomer", "=", True), ("fullName", "like", client), _own(s, "companySet.id")],
                    ["fullName", "partnerSeq"], 10)
    exact = [r for r in rows if r.get("fullName", "").lower().endswith(client.lower())]
    rows = exact if len(exact) == 1 else rows
    if not rows:
        raise AxelorError(f"Aucun client « {client} ». Crée-le d'abord avec creer_client.")
    if len(rows) > 1:
        raise AxelorError("Plusieurs clients correspondent : " + ", ".join(r["fullName"] for r in rows)
                          + ". Lequel ?")
    return rows[0]


def _order(s, numero):
    """Commande par numéro (DV260003) ou, pour un brouillon sans numéro, par « #id »."""
    numero = str(numero).strip().upper()
    crit = [("id", "=", int(numero[1:]))] if numero.startswith("#") else [("saleOrderSeq", "=", numero)]
    crit.append(_own(s))
    rows = s.search(M["order"], crit, ["saleOrderSeq", "statusSelect", "clientPartner.fullName", "inTaxTotal",
                                       "deliveryState", "invoicingState"], 1)
    if not rows:
        raise AxelorError(f"Commande {numero} introuvable.")
    return rows[0]


def _parse_lines(articles):
    """« VEL-001:2, chaîne vélo:1 » ou « 2 VEL-001 ; 1 GEM-002 » → [(texte article, quantité)]."""
    out = []
    for part in re.split(r"[,;\n]+", articles):
        part = part.strip()
        if not part:
            continue
        m1 = re.match(r"^(.*?)\s*[:x×]\s*(\d+(?:[.,]\d+)?)$", part)
        m2 = re.match(r"^(\d+(?:[.,]\d+)?)\s*[x×]?\s+(.+)$", part)
        if m1:
            out.append((m1.group(1), float(m1.group(2).replace(",", "."))))
        elif m2:
            out.append((m2.group(2), float(m2.group(1).replace(",", "."))))
        else:
            out.append((part, 1.0))
    if not out:
        raise AxelorError("Aucun article indiqué.")
    return out


# ------------------------------------------------------------------ 11
def creer_client(s: UserSession, nom: str, telephone: str = None, societe: bool = False, confirmer: bool = False):
    """Crée un client (particulier par défaut, ou société) avec son téléphone et une adresse à Yaoundé."""
    existing = s.search(M["partner"], [("fullName", "like", nom)], ["fullName"], 5)
    if not confirmer:
        return _preview(f"Créer le client « {nom} »" + (f", tél. {telephone}" if telephone else ""),
                        [f"Clients au nom proche déjà existants : {', '.join(r['fullName'] for r in existing)}"]
                        if existing else [])
    company = _company(s)
    xaf = s.search("com.axelor.apps.base.db.Currency", [("code", "=", "XAF")], ["code"], 1)
    cash = s.search(M["payment_mode"], [("code", "=", "ESPECES")], ["code"], 1)
    data = {"name": nom, "partnerTypeSelect": 1 if societe else 2, "isCustomer": True,
            "companySet": [{"id": company["id"]}]}
    if not societe:
        data["firstName"] = ""
    if xaf:
        data["currency"] = {"id": xaf[0]["id"]}
    if cash:
        data["inPaymentMode"] = {"id": cash[0]["id"]}
    cond = _payment_condition(s)
    if cond:  # sans condition de paiement, la facture du client ne peut pas être validée
        data["paymentCondition"] = cond
    if telephone:
        data["mobilePhone"] = telephone
    partner = s.save(M["partner"], data)
    out = {"fait": True}
    try:
        _address(s, partner)  # sans adresse de facturation, la facture ne peut pas être validée
    except AxelorError:
        # le client existe déjà : ne pas annoncer un échec, mais dire ce qui manque
        out["attention"] = ("Client créé sans adresse : ton rôle ne peut pas créer d'adresse. "
                            "Sa facture ne pourra pas être validée tant qu'un administrateur ne lui a pas ajouté d'adresse.")
    p = s.read(M["partner"], partner["id"])
    return {**out, "client": p.get("fullName"), "code": p.get("partnerSeq")}


def _payment_condition(s):
    rows = s.search("com.axelor.apps.account.db.PaymentCondition", [("code", "=", PAYMENT_CONDITION)], ["code"], 1)
    return {"id": rows[0]["id"]} if rows else None


def _address(s, partner):
    country = s.search(M["country"], [("alpha2Code", "=", "CM")], ["name"], 1)
    city = s.search(M["city"], [("name", "=", "Yaoundé")], ["name"], 1)
    if not (country and city):
        return
    addr = s.save(M["address"], {"addressL4": "Centre-ville", "streetName": "Centre-ville", "zip": "00000",
                                 "addressL6": "00000 Yaoundé", "townName": "Yaoundé",
                                 "city": {"id": city[0]["id"]}, "country": {"id": country[0]["id"]},
                                 "fullName": "Centre-ville 00000 Yaoundé CAMEROUN"})
    s.save(M["partner_address"], {"partner": {"id": partner["id"]}, "address": {"id": addr["id"]},
                                  "isInvoicingAddr": True, "isDeliveryAddr": True, "isDefaultAddr": True})
    cur = s.read(M["partner"], partner["id"])
    s.save(M["partner"], {"id": partner["id"], "version": cur["version"], "mainAddress": {"id": addr["id"]}})


# ------------------------------------------------------------------ 12
def creer_devis(s: UserSession, client: str, articles: str, confirmer: bool = False):
    """Crée un devis brouillon. articles : « code ou nom:quantité » séparés par des virgules,
    ex. « VEL-001:2, GEM-002:1 ». Prix, TVA et totaux sont calculés par Axelor."""
    cl = _client(s, client)
    lines = []
    for text, qty in _parse_lines(articles):
        found = _find_product(s, text)
        if len(found) > 1:
            raise AxelorError(f"« {text} » est ambigu : " + ", ".join(f"{p['code']} ({p['name']})" for p in found)
                              + ". Précise le code.")
        lines.append((found[0], qty))
    if not confirmer:
        ht = sum(float(p.get("salePrice") or 0) * q for p, q in lines)
        return _preview(f"Devis pour {cl['fullName']}",
                        [f"{_num(q)} × {p['code']} {p['name']} à {_money(p.get('salePrice'))} HT" for p, q in lines]
                        + [f"Total estimé : {_money(ht)} HT, environ {_money(ht * (1 + VAT))} TTC"])
    company = _company(s)
    shop = _shop(s, company)
    # valeurs par défaut du formulaire (onnew) : vendeur, devise, paramètres d'impression… Sans
    # printingSettings, la facture héritée n'a pas de mise en page et sa ventilation échoue
    # (« Missing HeaderHeight, FooterHeight, AddressPositionSelect parameter(s) »).
    ctx = {k: v for k, v in _values(s.action("action-sale-order-method-onnew", M["order"],
                                             {"saleOrderTypeSelect": 1, "statusSelect": 0})).items()
           if not k.startswith("$")}
    ctx.update({"company": {"id": company["id"]}, "clientPartner": {"id": cl["id"]},
                "statusSelect": 1, "saleOrderTypeSelect": 1,
                "creationDate": ctx.get("creationDate") or date.today().isoformat(), "saleOrderLineList": []})
    ctx["stockLocation"] = {"id": shop["id"]}
    ctx.update(_values(s.action("action-sale-order-method-client-partner-onchange", M["order"],
                                {**ctx, "_source": "clientPartner"})))
    order_lines = []
    for p, qty in lines:
        # sans _model dans _parent, Axelor ne retrouve pas la commande : ligne sans prix, ni unité, ni taxe
        lctx = {"product": {"id": p["id"]}, "qty": qty, "productName": p["name"],
                "_parent": {**ctx, "_model": M["order"]}}
        vals = _values(s.action("action-sale-order-line-method-get-product-information", M["order_line"],
                                {**lctx, "_source": "product"}))
        order_lines.append({"product": {"id": p["id"]}, "qty": qty, "productName": p["name"], **vals})
    ctx["saleOrderLineList"] = order_lines
    ctx.update(_values(s.action("action-sale-order-method-on-line-change", M["order"],
                                {**ctx, "_source": "saleOrderLineList"})))
    order = s.save(M["order"], _clean(ctx))
    o = s.read(M["order"], order["id"])
    # Un brouillon n'a pas encore de numéro DV : « ref_outil » ne sert qu'à rappeler un outil, jamais à
    # l'afficher (on parle du « devis brouillon de <client> »).
    return {"fait": True, "devis": f"brouillon de {cl['fullName']} (le numéro DV est attribué à la confirmation)",
            "ref_outil": f"#{o['id']}",
            "client": cl["fullName"], "total_ht": _money(o.get("exTaxTotal")), "tva": _money(o.get("taxTotal")),
            "total_ttc": _money(o.get("inTaxTotal")), "suite": f"confirmer_commande numero=#{o['id']}"}


# ------------------------------------------------------------------ 13
def confirmer_commande(s: UserSession, numero: str, confirmer: bool = False):
    """Finalise un devis puis confirme la commande (#id pour un brouillon, ou DV…). La livraison est créée."""
    o = _order(s, numero)
    if o["statusSelect"] not in (1, 2):
        raise AxelorError(f"La commande {o.get('saleOrderSeq') or numero} est déjà confirmée ou annulée.")
    if not confirmer:
        return _preview(f"Confirmer la commande de {o.get('clientPartner.fullName')}, "
                        f"{_money(o.get('inTaxTotal'))} TTC")
    msgs = []
    if o["statusSelect"] == 1:
        msgs += _button(s, M["order"], o["id"], "action-group-sale-order-finalize-quotation", "finalizeBtn")
    msgs += _button(s, M["order"], o["id"], "action-sale-group-confirmed", "confirmBtn")
    o = s.read(M["order"], o["id"])
    moves = s.search(M["move"], [("origin", "=", o.get("saleOrderSeq")), _own(s)], ["stockMoveSeq", "statusSelect"], 5)
    return {"fait": True, "commande": o.get("saleOrderSeq"), "statut": o.get("statusSelect"),
            "livraison": [m.get("stockMoveSeq") for m in moves], "messages": msgs}


# ------------------------------------------------------------------ 14
def reserver_articles(s: UserSession, numero: str, confirmer: bool = False):
    """Réserve en stock tous les articles d'une commande confirmée (réservation client)."""
    o = _order(s, numero)
    if not confirmer:
        return _preview(f"Réserver le stock de la commande {o.get('saleOrderSeq')} ({o.get('clientPartner.fullName')})")
    msgs = _button(s, M["order"], o["id"], "save,action-sale-order-method-reserve-all", "reserveAllItem")
    return {"fait": True, "commande": o.get("saleOrderSeq"), "messages": msgs}


# ------------------------------------------------------------------ 15
def realiser_livraison(s: UserSession, numero: str, confirmer: bool = False):
    """Valide la sortie de stock d'une livraison (BL…) ou de la livraison d'une commande (DV…)."""
    numero = numero.strip().upper()
    rows = s.search(M["move"], [("stockMoveSeq", "=", numero), _own(s)], ["stockMoveSeq", "statusSelect", "origin"], 1) or \
        s.search(M["move"], [("origin", "=", numero), ("statusSelect", "=", 2), _own(s)],
                 ["stockMoveSeq", "statusSelect", "origin"], 1)
    if not rows:
        raise AxelorError(f"Aucune livraison à réaliser pour {numero}.")
    mv = rows[0]
    if mv["statusSelect"] != 2:
        raise AxelorError(f"La livraison {mv['stockMoveSeq']} n'est pas au statut « planifiée ».")
    if not confirmer:
        return _preview(f"Réaliser la livraison {mv['stockMoveSeq']} (commande {mv.get('origin')}) : "
                        "le stock de la boutique sera diminué")
    msgs = _button(s, M["move"], mv["id"],
                   "action-supplychain-stock-move-method-check-qty-greater-than-remaining-qty-to-receive,"
                   "action-group-stock-stockmove-realize-click", "realizeBtn")
    mv = s.read(M["move"], mv["id"])
    return {"fait": mv.get("statusSelect") == 3, "livraison": mv.get("stockMoveSeq"), "messages": msgs}


# ------------------------------------------------------------------ 16
def generer_facture(s: UserSession, numero: str, confirmer: bool = False):
    """Crée la facture (brouillon) d'une commande confirmée. La validation est faite par la caisse."""
    o = _order(s, numero)
    if o["statusSelect"] < 3:
        raise AxelorError("La commande doit d'abord être confirmée.")
    seq = o.get("saleOrderSeq")
    # Un second appel (modèle qui répète l'outil, double clic) ne doit pas créer une seconde facture :
    # Axelor l'accepterait et la commande serait facturée deux fois.
    deja = s.search(M["invoice"], [("saleOrder.id", "=", o["id"]), ("statusSelect", "!=", 4)],
                    ["invoiceId", "statusSelect", "inTaxTotal"], 1, sort=["id"])
    if deja:
        f = deja[0]
        return {"fait": True, "deja_facturee": True, "commande": seq, "montant": _money(f.get("inTaxTotal")),
                "facture": f.get("invoiceId") or f"brouillon de la commande {seq}",
                "suite": "Cette commande a déjà sa facture : rien n'a été créé." +
                         (f" La caisse la valide avec valider_facture numero={seq}." if f.get("statusSelect") == 1 else "")}
    if not confirmer:
        return _preview(f"Générer la facture de {seq}, {_money(o.get('inTaxTotal'))} TTC")
    # Comme l'interface : le bouton ouvre l'assistant « Invoicing » (même modèle SaleOrder), dont le
    # chargement (wizard-onload) prépare les lignes à facturer ; puis « Générer » avec operationSelect=1
    # (facture complète). Sans l'onload, Axelor répond « Please enter amount to invoice ».
    _button(s, M["order"], o["id"], "action-supplychain-sale-order-group-generate-invoice", "generateInvoiceBtn")
    wiz = {**s.read(M["order"], o["id"]), "_viewName": "sale-order-invoicing-wizard-form", "_viewType": "form"}
    for k, v in _values(s.action("action-group-sale-order-invoicing-wizard-onload", M["order"], wiz)).items():
        wiz[k.lstrip("$")] = v
    wiz.update({"operationSelect": 1, "amountToInvoice": str(wiz.get("amountToInvoice") or "0"),
                "_signal": "createInvoiceBtn", "_source": "createInvoiceBtn"})
    _values(s.action("action-group-sale-order-invoicing-wizard-generate", M["order"], wiz))
    inv = s.search(M["invoice"], [("saleOrder.id", "=", o["id"])], ["invoiceId", "statusSelect", "inTaxTotal"], 5,
                   sort=["-id"])
    if not inv:
        raise AxelorError("La facture n'a pas été créée.")
    seq = o.get("saleOrderSeq")
    return {"fait": True, "facture": f"brouillon de la commande {seq} (le numéro FC est attribué à la validation)",
            "commande": seq, "montant": _money(inv[0].get("inTaxTotal")),
            "suite": f"La caisse la valide avec valider_facture numero={seq}."}


def _invoice(s, numero):
    numero = str(numero).strip().upper()
    fields = ["invoiceId", "statusSelect", "inTaxTotal", "amountRemaining", "partner.fullName",
              "saleOrder.saleOrderSeq"]
    if numero.startswith("#"):
        rows = s.search(M["invoice"], [("id", "=", int(numero[1:])), _own(s)], fields, 1)
    else:
        rows = s.search(M["invoice"], [("invoiceId", "=", numero), _own(s)], fields, 1) or \
            s.search(M["invoice"], [("saleOrder.saleOrderSeq", "=", numero), ("statusSelect", "!=", 4), _own(s)],
                     fields, 1, sort=["-id"])
    if not rows:
        raise AxelorError(f"Facture {numero} introuvable.")
    return rows[0]


# ------------------------------------------------------------------ 17
def valider_facture(s: UserSession, numero: str, confirmer: bool = False):
    """Valide et comptabilise une facture brouillon (#id ou numéro de commande) : elle reçoit son numéro FC.
    Réservé à la caisse, au comptable et au gérant."""
    if s.role not in CASH_ROLES:
        raise AxelorError("La validation des factures est réservée à la caisse.")
    inv = _invoice(s, numero)
    if inv["statusSelect"] not in (1, 2):
        raise AxelorError(f"La facture {inv.get('invoiceId') or numero} est déjà validée.")
    if not confirmer:
        return _preview(f"Valider la facture de {inv.get('partner.fullName')}, {_money(inv.get('inTaxTotal'))} TTC")
    full = s.read(M["invoice"], inv["id"])
    if not full.get("printingSettings"):  # sinon la ventilation échoue (mise en page de la facture absente)
        comp = s.search(M["company"], [("id", "=", (full.get("company") or {}).get("id"))], ["printingSettings"], 1)
        if comp and comp[0].get("printingSettings"):
            s.save(M["invoice"], {"id": full["id"], "version": full["version"],
                                  "printingSettings": {"id": comp[0]["printingSettings"]["id"]}})
            full = s.read(M["invoice"], inv["id"])
    if not full.get("paymentCondition"):  # client créé sans condition : « Payment condition missing »
        p = s.search(M["partner"], [("id", "=", (full.get("partner") or {}).get("id"))], ["paymentCondition"], 1)
        cond = (p[0].get("paymentCondition") if p else None) or _payment_condition(s)
        if cond:
            s.save(M["invoice"], {"id": full["id"], "version": full["version"], "paymentCondition": {"id": cond["id"]}})
            full = s.read(M["invoice"], inv["id"])
    if not full.get("invoiceTermList"):  # échéances absentes (condition ajoutée après coup) : écriture déséquilibrée
        vals = _values(s.action("action-invoice-method-generate-invoice-terms", M["invoice"], dict(full)))
        if vals.get("invoiceTermList"):
            s.save(M["invoice"], _clean({"id": full["id"], "version": full["version"],
                                         "invoiceTermList": vals["invoiceTermList"]}))
    msgs = []
    if inv["statusSelect"] == 1:
        msgs += _button(s, M["invoice"], inv["id"], "action-invoice-group-on-validate", "validateBtn")
    msgs += _button(s, M["invoice"], inv["id"], "action-budget-invoice-group-ventilate-button", "ventilateBtn")
    inv = s.read(M["invoice"], inv["id"])
    if inv.get("statusSelect") != 3:
        raise AxelorError("La facture n'a pas pu être comptabilisée"
                          + (f" : {' ; '.join(msgs)}" if msgs else "."))
    return {"fait": True, "facture": inv.get("invoiceId"), "a_payer": _money(inv.get("amountRemaining"))}


# ------------------------------------------------------------------ 18
def enregistrer_paiement(s: UserSession, facture: str, mode: str = "especes", montant: float = None,
                         confirmer: bool = False):
    """Encaisse une facture validée (FC…, ou numéro de commande). mode : especes, mtn, orange.
    Encaisse le reste à payer complet (pas encore de paiement partiel). Réservé à la caisse, au comptable et au gérant."""
    if s.role not in CASH_ROLES:
        raise AxelorError("L'encaissement est réservé à la caisse.")
    inv = _invoice(s, facture)
    if inv["statusSelect"] != 3:
        raise AxelorError("La facture doit d'abord être validée (valider_facture).")
    rest = float(inv.get("amountRemaining") or 0)
    amount = float(montant) if montant else rest
    if rest <= 0:
        raise AxelorError(f"La facture {inv['invoiceId']} est déjà payée.")
    if amount > rest:
        raise AxelorError(f"Le montant dépasse le reste à payer ({_money(rest)}).")
    code = PAYMENT_MODES.get(mode.strip().lower(), mode.strip().upper())
    pm = s.search(M["payment_mode"], [("code", "=", code)], ["code", "name"], 1)
    if not pm:
        raise AxelorError(f"Mode de paiement inconnu : {mode} (espèces, MTN MoMo ou Orange Money).")
    if not confirmer:
        return _preview(f"Encaisser {_money(amount)} en {pm[0]['name']} sur la facture {inv['invoiceId']} "
                        f"({inv.get('partner.fullName')})")
    if round(amount) != round(rest):
        raise AxelorError("Le paiement partiel n'est pas encore pris en charge par le chatbot : "
                          "encaisse le reste à payer complet, ou passe par Axelor.")
    # Comme l'interface : le formulaire de paiement s'ouvre avec la facture en contexte (_invoice) et
    # action-invoice-payment-group-new prépare les échéances payées (invoiceTermPaymentList). Sans elles,
    # Axelor enregistre le paiement et solde la facture SANS écriture de trésorerie.
    full = s.read(M["invoice"], inv["id"])
    ctx = {"_invoice": full, "_id": inv["id"], "statusSelect": 0, "amount": "0", "applyFinancialDiscount": False}
    for k, v in _values(s.action("action-invoice-payment-group-new", M["payment"], ctx)).items():
        ctx[k.lstrip("$")] = v
    if not ctx.get("invoiceTermPaymentList"):
        raise AxelorError("Axelor n'a pas préparé l'échéance à payer : paiement non enregistré.")
    ctx.update({"paymentMode": {"id": pm[0]["id"]}, "paymentDate": date.today().isoformat(),
                "_signal": "saveBtn", "_source": "saveBtn"})
    _values(s.action("action-invoice-payment-method-check-and-save", M["payment"], ctx))
    data = _clean({k: v for k, v in ctx.items() if k not in ("invoiceTerms",)})
    for line in data.get("invoiceTermPaymentList") or []:
        line.pop("invoicePayment", None)  # référence circulaire vers le paiement en cours de création
    pay = s.save(M["payment"], data)
    pay = s.read(M["payment"], pay["id"])
    if not pay.get("move"):
        raise AxelorError(f"Paiement #{pay['id']} enregistré sans écriture comptable : à vérifier dans Axelor.")
    inv = s.read(M["invoice"], inv["id"])
    return {"fait": True, "facture": inv.get("invoiceId"), "encaisse": _money(amount), "mode": pm[0]["name"],
            "reste_a_payer": _money(inv.get("amountRemaining"))}



# ------------------------------------------------------------------ 19
def _location(s, nom):
    """Emplacement interne de la société par son nom (Réserve, Boutique)."""
    rows = s.search(M["location"], [("name", "like", nom.strip()), ("typeSelect", "=", 1), _own(s)], ["name"], 5)
    exact = [r for r in rows if r["name"].lower() == nom.strip().lower()]
    rows = exact or rows
    if len(rows) != 1:
        noms = ", ".join(r["name"] for r in rows) or "aucun"
        raise AxelorError(f"Emplacement « {nom} » introuvable ou ambigu ({noms}).")
    return rows[0]


def transferer_stock(s: UserSession, article: str, quantite: float, depuis: str = "Réserve", vers: str = "Boutique",
                     confirmer: bool = False):
    """Déplace des pièces d'un emplacement à l'autre de la société (par défaut de la Réserve vers la Boutique).
    Mouvement interne : le stock total et sa valeur ne changent pas, aucune écriture comptable."""
    from .lecture import _stock_by_product
    found = _find_product(s, article)
    if len(found) > 1:
        raise AxelorError(f"« {article} » est ambigu : " + ", ".join(f"{p['code']} ({p['name']})" for p in found)
                          + ". Précise le code.")
    p = found[0]
    qty = float(quantite or 0)
    if qty <= 0:
        raise AxelorError("La quantité à transférer doit être positive.")
    src, dst = _location(s, depuis), _location(s, vers)
    if src["id"] == dst["id"]:
        raise AxelorError("L'emplacement de départ et celui d'arrivée sont identiques.")
    per = _stock_by_product(s, [p["id"]], per_location=True).get(p["id"], {})
    dispo = per.get(src["name"], {}).get("actuel", 0)
    if qty > dispo:
        raise AxelorError(f"Seulement {_num(dispo)} {p['code']} en {src['name']} : impossible d'en transférer {_num(qty)}.")
    avant = per.get(dst["name"], {}).get("actuel", 0)
    if not confirmer:
        return _preview(f"Transférer {_num(qty)} × {p['code']} {p['name']} de la {src['name']} vers la {dst['name']}",
                        [f"{src['name']} : {_num(dispo)} → {_num(dispo - qty)}",
                         f"{dst['name']} : {_num(avant)} → {_num(avant + qty)}",
                         "Le stock total ne change pas."])
    company = _company(s)
    model = M["move"]
    # Comme l'interface : formulaire neuf (onnew), type « interne », emplacements, puis la ligne avec
    # l'action de l'article (unité, nom, prix) et celle de la quantité, enfin « Planifier » et « Réaliser ».
    ctx = {k: v for k, v in _values(s.action("action-group-stock-stockmove-onnew", model, {"typeSelect": 1})).items()
           if not k.startswith("$")}
    ctx.update({"company": {"id": company["id"]}, "typeSelect": 1, "statusSelect": 1,
                "fromStockLocation": {"id": src["id"]}, "toStockLocation": {"id": dst["id"]},
                "stockMoveLineList": []})
    line = {"product": {"id": p["id"]}, "qty": qty, "realQty": qty, "productName": p["name"],
            "fromStockLocation": {"id": src["id"]}, "toStockLocation": {"id": dst["id"]},
            "_parent": {**ctx, "_model": model}}
    line.update(_values(s.action("action-group-stock-stockmoveline-product-onchange", M["move_line"],
                                 {**line, "_source": "product"})))
    line.update({"qty": qty, "realQty": qty})  # l'action de l'article remet la quantité à 1
    line.update(_values(s.action("action-stock-move-line-group-qty-onchange", M["move_line"], {**line, "_source": "qty"})))
    line.update({"qty": qty, "realQty": qty})
    ctx["stockMoveLineList"] = [{k: v for k, v in line.items() if k != "_parent"}]
    mv = s.save(model, _clean(ctx))
    msgs = _button(s, model, mv["id"], "action-group-stock-stockmove-plan-click", "planBtn")
    msgs += _button(s, model, mv["id"], "action-group-stock-stockmove-realize-click", "realizeBtn")
    mv = s.read(model, mv["id"])
    if mv.get("statusSelect") != 3:
        raise AxelorError(f"Le transfert {mv.get('stockMoveSeq') or '#' + str(mv['id'])} est créé mais pas réalisé "
                          f"(statut {mv.get('statusSelect')}) : à vérifier dans Axelor.")
    per = _stock_by_product(s, [p["id"]], per_location=True).get(p["id"], {})
    return {"fait": True, "transfert": mv.get("stockMoveSeq"), "article": f"{p['code']} – {p['name']}",
            "quantite": _num(qty), "depuis": src["name"], "vers": dst["name"],
            "stock_apres": {k: v["actuel"] for k, v in per.items()}, "messages": msgs}



# ------------------------------------------------------------------ 20
PO, POL = "com.axelor.apps.purchase.db.PurchaseOrder", "com.axelor.apps.purchase.db.PurchaseOrderLine"


def commander_fournisseur(s: UserSession, article: str, quantite: float, fournisseur: str = None,
                          confirmer: bool = False):
    """Prépare une commande fournisseur (statut « demandée ») pour réapprovisionner un article. Sans fournisseur,
    reprend celui de la dernière commande de l'article ; sinon demande lequel. La validation (engagement auprès
    du fournisseur, création de la réception) se fait ensuite dans Axelor, prix confirmé."""
    from .agent import MARGIN_ROLES
    found = _find_product(s, article)
    if len(found) > 1:
        raise AxelorError(f"« {article} » est ambigu : " + ", ".join(f"{p['code']} ({p['name']})" for p in found)
                          + ". Précise le code.")
    p = found[0]
    qty = float(quantite or 0)
    if qty <= 0:
        raise AxelorError("La quantité à commander doit être positive.")
    suppliers = s.search(M["partner"], [("isSupplier", "=", True), _own(s, "companySet.id")], ["fullName", "name"], 50)
    if fournisseur:
        sup = [x for x in suppliers if fournisseur.strip().lower() in (x.get("fullName") or "").lower()]
    else:
        last = s.search(POL, [("product.id", "=", p["id"]), ("purchaseOrder.statusSelect", "!=", 5)],
                        ["purchaseOrder.supplierPartner.id"], 1, sort=["-id"])
        sid = last[0].get("purchaseOrder.supplierPartner.id") if last else None
        sup = [x for x in suppliers if x["id"] == sid]
    if len(sup) != 1:
        return {"precision_demandee": f"Chez quel fournisseur commander {p['code']} {p['name']} ?",
                "choix": [x.get("name") or x.get("fullName") for x in suppliers], "parametre": "fournisseur"}
    sup = sup[0]
    if not confirmer:
        details = [f"Fournisseur : {sup.get('name') or sup.get('fullName')}"]
        if s.role in MARGIN_ROLES:
            info = s.search(M["product"], [("id", "=", p["id"])], ["purchasePrice"], 1)
            pa = float((info[0].get("purchasePrice") if info else 0) or 0)
            if pa:
                details.append(f"Prix d'achat de la fiche : {_money(pa)} HT, soit {_money(pa * qty)} HT")
        details.append("La commande sera « demandée » : à valider dans Axelor une fois le prix confirmé.")
        return _preview(f"Commander {_num(qty)} × {p['code']} {p['name']}", details)
    company = _company(s)
    # Comme l'interface (relevé de tests/flux_achat.py) : formulaire neuf, fournisseur, ligne (l'action de
    # l'article remet la quantité à 1), recalcul des totaux, puis « Demander ».
    ctx = {k: v for k, v in _values(s.action("action-group-purchase-order-on-new-actions", PO, {})).items()
           if not k.startswith("$")}
    ctx.update({"company": {"id": company["id"]}, "supplierPartner": {"id": sup["id"]}, "purchaseOrderLineList": []})
    ctx.update(_values(s.action("action-group-purchase-order-partner-onchange", PO, {**ctx, "_source": "supplierPartner"})))
    line = {"product": {"id": p["id"]}, "qty": qty, "productName": p["name"], "_parent": {**ctx, "_model": PO}}
    line.update(_values(s.action("action-group-purchase-purchase-orderline-product-onchange", POL,
                                 {**line, "_source": "product"})))
    line["qty"] = qty
    line.update(_values(s.action("action-group-purchase-purchase-orderline-qty-onchange", POL, {**line, "_source": "qty"})))
    ctx["purchaseOrderLineList"] = [{k: v for k, v in line.items() if k != "_parent"}]
    ctx.update(_values(s.action("action-purchase-order-method-compute", PO, {**ctx, "_source": "purchaseOrderLineList"})))
    po = s.save(PO, _clean(ctx))
    msgs = _button(s, PO, po["id"], "action-purchase-order-method-requested", "requestedBtn")
    o = s.read(PO, po["id"])
    return {"fait": True, "commande_fournisseur": o.get("purchaseOrderSeq") or f"brouillon #{o['id']}",
            "article": f"{p['code']} – {p['name']}", "quantite": _num(qty),
            "fournisseur": sup.get("name") or sup.get("fullName"), "statut": "demandée",
            "suite": "À valider dans Axelor (Achats) une fois le prix confirmé avec le fournisseur.", "messages": msgs}


# ------------------------------------------------------------------ factures fournisseurs
INVOICE_PURCHASE, INVOICE_CANCELED = 1, 4        # iinvoice.operation.type.select, iaccount.invoice.status.select
PO_REQUESTED, PO_VALIDATED = 2, 3                # purchase.purchase.order.status.select


def _supplier(s, texte):
    """Un fournisseur de la société, par code (partnerSeq) ou par nom. Plusieurs candidats : demande lequel."""
    t = str(texte or "").strip()
    if not t:
        raise AxelorError("Indique le fournisseur (nom ou code).")
    base = [("isSupplier", "=", True), _own(s, "companySet.id")]
    fields = ["fullName", "name", "partnerSeq"]
    rows = s.search(M["partner"], base + [("partnerSeq", "=", t.upper())], fields, 1)
    if not rows:
        rows = s.search(M["partner"], base + [("fullName", "like", t)], fields, 20)
        exact = [r for r in rows if t.lower() in ((r.get("name") or "").lower(), (r.get("fullName") or "").lower())]
        rows = exact if len(exact) == 1 else rows
    if not rows:
        raise AxelorError(f"Aucun fournisseur ne correspond à « {t} ». Il faut d'abord créer sa fiche dans Axelor.")
    if len(rows) > 1:
        return {"precision_demandee": f"Plusieurs fournisseurs correspondent à « {t} » : lequel ?",
                "choix": [r.get("name") or r.get("fullName") for r in rows], "parametre": "fournisseur"}
    return rows[0]


def _supplier_lines(s, lignes):
    """lignes : liste JSON [{"article": "VEL-001", "quantite": 5, "prix_unitaire_ht": 45000}] (code ou nom d'article)."""
    try:
        items = json.loads(lignes) if isinstance(lignes, str) else list(lignes or [])
    except ValueError:
        raise AxelorError('lignes : liste JSON attendue, par exemple '
                          '[{"article": "VEL-001", "quantite": 5, "prix_unitaire_ht": 45000}].')
    if not items or not all(isinstance(x, dict) for x in items):
        raise AxelorError("Aucune ligne de facture lisible.")
    out = []
    for it in items:
        found = _find_product(s, str(it.get("article") or ""))
        if len(found) > 1:
            raise AxelorError(f"« {it.get('article')} » est ambigu : "
                              + ", ".join(f"{p['code']} ({p['name']})" for p in found) + ". Précise le code.")
        p = found[0]
        try:
            qty = float(it.get("quantite") or 0)
            price = float(it["prix_unitaire_ht"])
        except (KeyError, TypeError, ValueError):
            raise AxelorError(f"Quantité ou prix unitaire HT manquant pour {p['code']}.")
        if qty <= 0 or price < 0:
            raise AxelorError(f"Quantité ou prix invalide pour {p['code']}.")
        out.append({"product": p, "qty": qty, "price": price})
    return out


def _open_orders(s, sup):
    """Commandes fournisseurs demandées ou validées de ce fournisseur, pas encore facturées."""
    rows = s.search(PO, [("supplierPartner.id", "=", sup["id"]), ("statusSelect", ">", 1), ("statusSelect", "<", 4),
                         _own(s)], ["purchaseOrderSeq", "statusSelect", "exTaxTotal"], 20, sort=["-id"])
    return [r for r in rows if not s.search(M["invoice"], [("purchaseOrder.id", "=", r["id"]),
                                                          ("statusSelect", "!=", INVOICE_CANCELED)], ["id"], 1)]


def _order_matching(s, sup, commande, items):
    """La commande fournisseur à facturer : du bon fournisseur, demandée ou validée, non facturée, mêmes lignes."""
    rows = s.search(PO, [("purchaseOrderSeq", "=", commande.strip().upper()), _own(s)],
                    ["purchaseOrderSeq", "statusSelect", "supplierPartner.id"], 1)
    if not rows:
        raise AxelorError(f"Commande fournisseur {commande} introuvable.")
    o = rows[0]
    if o.get("supplierPartner.id") != sup["id"]:
        raise AxelorError(f"La commande {o['purchaseOrderSeq']} n'est pas de ce fournisseur.")
    if o.get("statusSelect") not in (PO_REQUESTED, PO_VALIDATED):
        raise AxelorError(f"La commande {o['purchaseOrderSeq']} n'est ni demandée ni validée.")
    if s.search(M["invoice"], [("purchaseOrder.id", "=", o["id"]), ("statusSelect", "!=", INVOICE_CANCELED)], ["id"], 1):
        raise AxelorError(f"La commande {o['purchaseOrderSeq']} a déjà une facture.")
    cmd = s.search(POL, [("purchaseOrder.id", "=", o["id"])], ["product.id", "product.code", "qty", "price"], 100)
    ecarts = []
    att = {(l["product"]["id"]): l for l in items}
    for c in cmd:
        l = att.pop(c.get("product.id"), None)
        if l is None:
            ecarts.append(f"{c.get('product.code')} est sur la commande mais pas sur la facture")
            continue
        if abs(float(c.get("qty") or 0) - l["qty"]) > 1e-6:
            ecarts.append(f"{c.get('product.code')} : {_num(c.get('qty'))} commandé(s), {_num(l['qty'])} facturé(s)")
        if abs(float(c.get("price") or 0) - l["price"]) > 1:
            ecarts.append(f"{c.get('product.code')} : prix {_money(c.get('price'))} sur la commande, "
                          f"{_money(l['price'])} sur la facture")
    ecarts += [f"{l['product']['code']} est sur la facture mais pas sur la commande" for l in att.values()]
    if ecarts:
        raise AxelorError(f"La facture ne correspond pas à la commande {o['purchaseOrderSeq']} : " + " ; ".join(ecarts)
                          + ". Corrige la commande dans Axelor, ou saisis la facture sans commande (commande=aucune).")
    return o


def _new_order(s, sup, items):
    """Commande fournisseur aux prix de la facture, demandée puis validée (comme flux_achat.py)."""
    company = _company(s)
    ctx = {k: v for k, v in _values(s.action("action-group-purchase-order-on-new-actions", PO, {})).items()
           if not k.startswith("$")}
    ctx.update({"company": {"id": company["id"]}, "supplierPartner": {"id": sup["id"]}, "purchaseOrderLineList": []})
    ctx.update(_values(s.action("action-group-purchase-order-partner-onchange", PO, {**ctx, "_source": "supplierPartner"})))
    lignes = []
    for l in items:
        p = l["product"]
        line = {"product": {"id": p["id"]}, "qty": l["qty"], "productName": p["name"], "_parent": {**ctx, "_model": PO}}
        line.update(_values(s.action("action-group-purchase-purchase-orderline-product-onchange", POL,
                                     {**line, "_source": "product"})))
        line["qty"] = l["qty"]  # l'action de l'article remet la quantité à 1
        line.update(_values(s.action("action-group-purchase-purchase-orderline-qty-onchange", POL,
                                     {**line, "_source": "qty"})))
        line["price"] = l["price"]  # le prix de la facture, pas celui de la fiche (champ « price » de la ligne)
        line.update(_values(s.action("action-group-purchase-purchase-orderline-price-onchange", POL,
                                     {**line, "_source": "price"})))
        line["price"] = l["price"]
        lignes.append({k: v for k, v in line.items() if k != "_parent"})
    ctx["purchaseOrderLineList"] = lignes
    ctx.update(_values(s.action("action-purchase-order-method-compute", PO, {**ctx, "_source": "purchaseOrderLineList"})))
    po = s.save(PO, _clean(ctx))
    return {"id": po["id"], "statusSelect": 1}


def _invoice_from_order(s, po_id, numero, date_facture):
    """Assistant « Facturer » de la commande (tout facturer), puis numéro et date de la facture du fournisseur."""
    wiz = {**s.read(PO, po_id), "_viewName": "purchase-order-invoicing-wizard-form", "_viewType": "form"}
    for k, v in _values(s.action("action-group-purchase-order-invoicing-wizard-onload", PO, wiz)).items():
        wiz[k.lstrip("$")] = v
    wiz.update({"operationSelect": "1", "amountToInvoice": str(wiz.get("amountToInvoice") or "0"),
                "_signal": "createInvoiceBtn", "_source": "createInvoiceBtn"})
    _values(s.action("action-group-purchase-order-invoicing-wizard-generate", PO, wiz))
    inv = s.search(M["invoice"], [("purchaseOrder.id", "=", po_id), ("statusSelect", "!=", INVOICE_CANCELED)],
                   ["id", "version"], 1, sort=["-id"])
    if not inv:
        raise AxelorError("Axelor n'a pas généré la facture de la commande : à vérifier dans Achats.")
    s.save(M["invoice"], {"id": inv[0]["id"], "version": inv[0]["version"],
                          "supplierInvoiceNb": numero, "originDate": date_facture})
    return s.read(M["invoice"], inv[0]["id"])


def creer_facture_fournisseur(s: UserSession, fournisseur: str, numero: str, date_facture: str, lignes: str,
                              commande: str = None, total_ttc_document: float = None, confirmer: bool = False):
    """Saisit une facture fournisseur en BROUILLON, à partir de ce qui est écrit sur la facture papier ou PDF.
    fournisseur : nom ou code. numero : numéro de la facture du fournisseur. date_facture : AAAA-MM-JJ.
    lignes : liste JSON [{"article": "VEL-001", "quantite": 5, "prix_unitaire_ht": 45000}].
    commande : la commande fournisseur (CF…) qu'elle facture ; « aucune » pour en créer une aux prix de la facture.
    total_ttc_document : le total TTC lu sur la facture, comparé au total calculé. Réservé au gérant et à la compta.
    La facture se valide ensuite avec valider_facture."""
    from .agent import PURCHASE_INVOICE_ROLES
    if s.role not in PURCHASE_INVOICE_ROLES:
        raise AxelorError("La saisie des factures fournisseurs est réservée au gérant et à la comptabilité.")
    numero = str(numero or "").strip()
    if not numero:
        raise AxelorError("Indique le numéro de la facture du fournisseur.")
    try:
        jour = date.fromisoformat(str(date_facture).strip())
    except ValueError:
        raise AxelorError("La date de la facture doit être au format AAAA-MM-JJ.")
    if jour > date.today():
        raise AxelorError("La date de la facture est dans le futur.")
    sup = _supplier(s, fournisseur)
    if "precision_demandee" in sup:
        return sup
    nom = sup.get("name") or sup.get("fullName")
    deja = s.search(M["invoice"], [("operationTypeSelect", "=", INVOICE_PURCHASE), ("partner.id", "=", sup["id"]),
                                   ("supplierInvoiceNb", "=", numero), ("statusSelect", "!=", INVOICE_CANCELED)],
                    ["invoiceId"], 1)
    if deja:
        raise AxelorError(f"La facture {numero} de {nom} est déjà saisie ({deja[0].get('invoiceId') or 'brouillon'}).")
    items = _supplier_lines(s, lignes)
    ht = sum(l["qty"] * l["price"] for l in items)
    sans_commande = str(commande or "").strip().lower() in ("aucune", "non", "nouvelle", "sans")
    order = None
    if commande and not sans_commande:
        order = _order_matching(s, sup, commande, items)
    elif not commande:
        ouvertes = _open_orders(s, sup)
        if ouvertes:
            return {"precision_demandee": f"{nom} a des commandes en cours : cette facture en règle-t-elle une ? "
                                          "Sinon, réponds « aucune ».",
                    "choix": [o["purchaseOrderSeq"] for o in ouvertes] + ["aucune"], "parametre": "commande"}
    if not confirmer:
        details = [f"Fournisseur : {nom}", f"Facture n° {numero} du {jour:%d/%m/%Y}"]
        details += [f"{_num(l['qty'])} × {l['product']['code']} {l['product']['name']} à {_money(l['price'])} HT"
                    for l in items]
        ttc = ht * (1 + VAT)
        details.append(f"Total {_money(ht)} HT, environ {_money(ttc)} TTC (TVA recalculée par Axelor)")
        if total_ttc_document is not None and abs(float(total_ttc_document) - ttc) > 1:
            details.append(f"Attention : la facture indique {_money(total_ttc_document)} TTC.")
        if order:
            details.append(f"Rattachée à la commande {order['purchaseOrderSeq']}"
                           + (", qui sera validée." if order["statusSelect"] == PO_REQUESTED else "."))
        else:
            details.append("Une commande fournisseur sera créée aux prix de la facture et validée : sa réception "
                           "sera à réaliser à l'arrivée de la marchandise.")
        details.append("La facture sera en brouillon, à valider ensuite par la comptabilité.")
        return _preview(f"Saisir la facture fournisseur {numero} de {nom}", details)
    if order is None:
        order = _new_order(s, sup, items)
        _button(s, PO, order["id"], "action-purchase-order-method-requested", "requestedBtn")
        order["statusSelect"] = PO_REQUESTED
    if order["statusSelect"] == PO_REQUESTED:
        _button(s, PO, order["id"], "action-group-purchase-order-on-validate-actions", "validateBtn")
    o = s.read(PO, order["id"])
    if o.get("statusSelect") != PO_VALIDATED:
        raise AxelorError(f"La commande {o.get('purchaseOrderSeq') or order['id']} n'a pas pu être validée : "
                          "rien n'a été facturé, à vérifier dans Achats.")
    inv = _invoice_from_order(s, order["id"], numero, jour.isoformat())
    out = {"fait": True, "facture": inv.get("invoiceId") or "brouillon", "numero_fournisseur": numero,
           "fournisseur": nom, "commande": o.get("purchaseOrderSeq"), "statut": "brouillon",
           "total_ht": _money(inv.get("exTaxTotal")), "total_ttc": _money(inv.get("inTaxTotal")),
           "suite": f"valider_facture numero=#{inv['id']}"}
    if total_ttc_document is not None and abs(float(total_ttc_document) - float(inv.get("inTaxTotal") or 0)) > 1:
        out["attention"] = (f"Le total TTC d'Axelor ({_money(inv.get('inTaxTotal'))}) diffère de celui de la facture "
                            f"({_money(total_ttc_document)}) : à vérifier avant de valider.")
    return out


OUTILS = [creer_client, creer_devis, confirmer_commande, reserver_articles, realiser_livraison,
          generer_facture, valider_facture, enregistrer_paiement, transferer_stock, commander_fournisseur,
          creer_facture_fournisseur]
