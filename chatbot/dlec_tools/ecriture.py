"""Outils d'écriture du chatbot DLEC, construits sur le relevé des actions de l'interface
(docs/releve_actions.md) : on rejoue les mêmes actions Axelor que les boutons, pour que les
calculs métier (prix, TVA, totaux, séquences, stock, écritures) soient faits par Axelor.

Tous les outils fonctionnent en deux temps :
- sans `confirmer` : ils décrivent ce qui va être fait, sans rien écrire ;
- avec `confirmer=true` : ils exécutent. Le LLM ne doit le faire qu'après l'accord explicite de l'utilisateur.
Les droits sont ceux de l'utilisateur connecté : Axelor refuse ce que son rôle ne permet pas.
"""
import os
import re
from datetime import date

from .lecture import M as ML, _find_product, _money, _num
from .session import AxelorError, UserSession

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
COMPANY = os.environ.get("DLEC_COMPANY", "DLEC TEST")
SHOP = os.environ.get("DLEC_SHOP_LOCATION", "Boutique")
VAT = 0.1925
PAYMENT_MODES = {"especes": "ESPECES", "espèces": "ESPECES", "cash": "ESPECES",
                 "mtn": "MTN MOMO", "momo": "MTN MOMO", "mtn momo": "MTN MOMO",
                 "orange": "ORANGE MONEY", "orange money": "ORANGE MONEY", "om": "ORANGE MONEY"}
CASH_ROLES = {"caisse", "compta", "gerant", "admin"}


# ------------------------------------------------------------------ mécanique commune
def _preview(resume, details=None):
    return {"a_confirmer": True, "resume": resume, "details": details or [],
            "instruction": "Montre ce résumé à l'utilisateur et demande-lui de confirmer. "
                           "Rappelle ensuite cet outil avec les mêmes paramètres et confirmer=true."}


def _clean(d):
    """Retire les clés techniques du client web ($…, _…) avant un enregistrement."""
    if isinstance(d, dict):
        return {k: _clean(v) for k, v in d.items() if not k.startswith(("$", "_"))}
    if isinstance(d, list):
        return [_clean(x) for x in d]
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
                    messages.append(re.sub(r"<[^>]+>", " ", str(it[k])).strip())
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
    rows = s.search(M["company"], [("name", "=", COMPANY)], ["name"], 1) or s.search(M["company"], [], ["name"], 1)
    if not rows:
        raise AxelorError("Société introuvable.")
    return rows[0]


def _client(s, client):
    rows = s.search(M["partner"], [("isCustomer", "=", True), ("fullName", "like", client)],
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
    if telephone:
        data["mobilePhone"] = telephone
    partner = s.save(M["partner"], data)
    _address(s, partner)  # sans adresse de facturation, la facture ne peut pas être validée
    p = s.read(M["partner"], partner["id"])
    return {"fait": True, "client": p.get("fullName"), "code": p.get("partnerSeq")}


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
    shop = s.search(M["location"], [("name", "=", SHOP)], ["name"], 1)
    ctx = {"company": {"id": company["id"]}, "clientPartner": {"id": cl["id"]}, "statusSelect": 1,
           "creationDate": date.today().isoformat(), "saleOrderLineList": []}
    if shop:
        ctx["stockLocation"] = {"id": shop[0]["id"]}
    ctx.update(_values(s.action("action-sale-order-method-client-partner-onchange", M["order"],
                                {**ctx, "_source": "clientPartner"})))
    order_lines = []
    for p, qty in lines:
        lctx = {"product": {"id": p["id"]}, "qty": qty, "productName": p["name"], "_parent": ctx}
        vals = _values(s.action("action-sale-order-line-method-get-product-information", M["order_line"],
                                {**lctx, "_source": "product"}))
        order_lines.append({"product": {"id": p["id"]}, "qty": qty, "productName": p["name"], **vals})
    ctx["saleOrderLineList"] = order_lines
    ctx.update(_values(s.action("action-sale-order-method-on-line-change", M["order"],
                                {**ctx, "_source": "saleOrderLineList"})))
    order = s.save(M["order"], _clean(ctx))
    o = s.read(M["order"], order["id"])
    return {"fait": True, "devis": f"#{o['id']} (le numéro DV est attribué à la confirmation)",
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
    moves = s.search(M["move"], [("origin", "=", o.get("saleOrderSeq"))], ["stockMoveSeq", "statusSelect"], 5)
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
    rows = s.search(M["move"], [("stockMoveSeq", "=", numero)], ["stockMoveSeq", "statusSelect", "origin"], 1) or \
        s.search(M["move"], [("origin", "=", numero), ("statusSelect", "=", 2)], ["stockMoveSeq", "statusSelect", "origin"], 1)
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
    if not confirmer:
        return _preview(f"Générer la facture de {o.get('saleOrderSeq')}, {_money(o.get('inTaxTotal'))} TTC")
    _button(s, M["order"], o["id"], "action-supplychain-sale-order-group-generate-invoice", "generateInvoiceBtn")
    _button(s, M["order"], o["id"], "action-group-sale-order-invoicing-wizard-generate", "createInvoiceBtn",
            extra={"operationSelect": 1, "amountToInvoice": 0})
    inv = s.search(M["invoice"], [("saleOrder.id", "=", o["id"])], ["invoiceId", "statusSelect", "inTaxTotal"], 5,
                   sort=["-id"])
    if not inv:
        raise AxelorError("La facture n'a pas été créée.")
    return {"fait": True, "facture": f"#{inv[0]['id']} (brouillon)", "montant": _money(inv[0].get("inTaxTotal")),
            "suite": "La caisse la valide avec valider_facture."}


def _invoice(s, numero):
    numero = str(numero).strip().upper()
    fields = ["invoiceId", "statusSelect", "inTaxTotal", "amountRemaining", "partner.fullName",
              "saleOrder.saleOrderSeq"]
    if numero.startswith("#"):
        rows = s.search(M["invoice"], [("id", "=", int(numero[1:]))], fields, 1)
    else:
        rows = s.search(M["invoice"], [("invoiceId", "=", numero)], fields, 1) or \
            s.search(M["invoice"], [("saleOrder.saleOrderSeq", "=", numero), ("statusSelect", "!=", 4)], fields, 1,
                     sort=["-id"])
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
    if inv["statusSelect"] == 1:
        _button(s, M["invoice"], inv["id"], "action-invoice-group-on-validate", "validateBtn")
    _button(s, M["invoice"], inv["id"], "action-budget-invoice-group-ventilate-button", "ventilateBtn")
    inv = s.read(M["invoice"], inv["id"])
    return {"fait": inv.get("statusSelect") == 3, "facture": inv.get("invoiceId"),
            "a_payer": _money(inv.get("amountRemaining"))}


# ------------------------------------------------------------------ 18
def enregistrer_paiement(s: UserSession, facture: str, mode: str = "especes", montant: float = None,
                         confirmer: bool = False):
    """Encaisse une facture validée (FC…, ou numéro de commande). mode : especes, mtn, orange.
    Montant par défaut : le reste à payer. Réservé à la caisse, au comptable et au gérant."""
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
    full = s.read(M["invoice"], inv["id"])
    s.save(M["payment"], {"invoice": {"id": inv["id"]}, "amount": str(round(amount)),
                          "paymentDate": date.today().isoformat(), "paymentMode": {"id": pm[0]["id"]},
                          "currency": full.get("currency"), "typeSelect": 2, "statusSelect": 0})
    inv = s.read(M["invoice"], inv["id"])
    return {"fait": True, "facture": inv.get("invoiceId"), "encaisse": _money(amount), "mode": pm[0]["name"],
            "reste_a_payer": _money(inv.get("amountRemaining"))}


OUTILS = [creer_client, creer_devis, confirmer_commande, reserver_articles, realiser_livraison,
          generer_facture, valider_facture, enregistrer_paiement]
