"""Reportings : « le point » d'une période, calculé sans le modèle (chiffres exacts, instantané, sans quota).

Tout est lu avec la session de l'utilisateur : Axelor applique ses droits. Chaque bloc est calculé à part ;
s'il échoue (droits, Axelor), il est omis sans faire tomber l'écran. Le coût et la marge ne sont lus que
pour les rôles qui y ont droit (MARGIN_ROLES), comme dans les outils du chat.

Blocs par rôle (ROLE_BLOCKS) : essentiel, kpis, serie, encaissements, factures, top, stock, vendeurs, mouvements.
L'« essentiel » est fait de règles (pas de texte généré) ; chaque constat peut porter une action :
- {"type": "outil", "tool": "transferer_stock" | "commander_fournisseur", "args": {...}} : aperçu puis confirmation ;
- {"type": "relancer", ...} : message WhatsApp préparé côté navigateur ;
- {"type": "cloture"} : comptage de la caisse ; {"type": "voir", "bloc": "..."} : défilement vers un bloc."""
from collections import defaultdict
from datetime import date, timedelta

from dlec_tools.agent import CASH_ROLES, MARGIN_ROLES
from dlec_tools.lecture import LOW_STOCK, M, ORDER_CONFIRMED, ORDER_DONE, VIRTUAL, _num, mouvements_stock
from dlec_tools.session import AxelorError, SessionExpired

from .cards import JOURS, MOIS

ROLE_BLOCKS = {
    "gerant": ["essentiel", "kpis", "serie", "encaissements", "factures", "top", "stock", "vendeurs"],
    "caisse": ["essentiel", "kpis", "encaissements", "factures"],
    "compta": ["essentiel", "kpis", "encaissements", "factures"],
    "vendeur": ["essentiel", "kpis", "serie", "top", "stock"],
    "magasinier": ["essentiel", "kpis", "stock", "mouvements"],
    "livreur": ["essentiel", "kpis", "stock", "mouvements"],
}
ACTION_ROLES = {  # qui voit quel bouton d'action (Axelor vérifie de toute façon les droits)
    "transferer_stock": {"gerant", "magasinier", "livreur"},
    "commander_fournisseur": {"gerant", "magasinier"},
    "relancer": CASH_ROLES | {"gerant"},
    "cloture": CASH_ROLES,
}
PERIODES = ("jour", "semaine", "mois")
INVOICE_SALE, INVOICE_PURCHASE, INVOICE_VENTILATED = 3, 1, 3
SHOP, RESERVE = "Boutique", "Réserve"


def _d(d):
    return f"{d.day} {MOIS[d.month - 1]}"


def periode(code, today=None):
    """Bornes de la période et de celle d'avant, libellés et découpage du graphique."""
    t = today or date.today()
    if code == "jour":
        d1 = d2 = t
        p1 = p2 = t - timedelta(days=7)
        return {"code": code, "debut": d1, "fin": d2, "avant_debut": p1, "avant_fin": p2,
                "titre": "Aujourd'hui", "sous_titre": f"{JOURS[t.weekday()].capitalize()} {_d(t)} · comparé à "
                                                     f"{JOURS[p1.weekday()]} dernier", "pas": "heure"}
    if code == "semaine":
        d1, d2 = t - timedelta(days=6), t
        p1, p2 = d1 - timedelta(days=7), d2 - timedelta(days=7)
        return {"code": code, "debut": d1, "fin": d2, "avant_debut": p1, "avant_fin": p2,
                "titre": "7 derniers jours", "sous_titre": f"Du {_d(d1)} au {_d(d2)} · comparé aux 7 jours d'avant",
                "pas": "jour"}
    d1, d2 = t.replace(day=1), t
    p_end = d1 - timedelta(days=1)
    p1 = p_end.replace(day=1)
    p2 = min(p_end, p1.replace(day=min(t.day, p_end.day)))
    return {"code": "mois", "debut": d1, "fin": d2, "avant_debut": p1, "avant_fin": p2,
            "titre": f"{MOIS[t.month - 1].capitalize()} {t.year}",
            "sous_titre": f"Du 1er au {_d(d2)} · comparé à la même période de {MOIS[p1.month - 1]}", "pas": "jour"}


def _safe(fn, *args):
    try:
        return fn(*args)
    except SessionExpired:
        raise
    except AxelorError:
        return None


def _orders(s, d1, d2, margin):
    fields = ["saleOrderSeq", "confirmationDateTime", "inTaxTotal", "exTaxTotal", "salespersonUser.name",
              "salespersonUser.code", "createdBy.name", "createdBy.code"]
    if margin:
        fields.append("totalGrossMargin")
    return s.search(M["order"], [("statusSelect", "in", [ORDER_CONFIRMED, ORDER_DONE]),
                                 ("confirmationDateTime", ">=", f"{d1}T00:00:00"),
                                 ("confirmationDateTime", "<", f"{d2 + timedelta(days=1)}T00:00:00")],
                    fields, 2000)


def _mine(orders, login):
    return [o for o in orders if (o.get("salespersonUser.code") or o.get("createdBy.code")) == login]


def _series(orders, p, which):
    """Montants TTC par heure (jour) ou par jour, sur la période (which=cur) ou celle d'avant (prev)."""
    if p["pas"] == "heure":
        hours = [int(str(o.get("confirmationDateTime") or "")[11:13] or 12) for o in orders]
        keys = list(range(min([8] + hours), max([19] + hours) + 1))  # 8 h à 19 h, élargi aux ventes hors horaires
        labels = [f"{h}h" for h in keys]
    else:
        d1 = p["debut"] if which == "cur" else p["avant_debut"]
        d2 = p["fin"] if which == "cur" else p["avant_fin"]
        n = (d2 - d1).days + 1
        keys = [d1 + timedelta(days=i) for i in range(n)]
        if p["code"] == "semaine":
            labels = [f"{JOURS[k.weekday()][:3]} {k.day}" for k in keys]
        else:
            labels = [str(k.day) for k in keys]
    vals = defaultdict(float)
    for o in orders:
        when = str(o.get("confirmationDateTime") or "")
        amount = float(o.get("inTaxTotal") or 0)
        if p["pas"] == "heure":
            try:
                h = int(when[11:13])
            except ValueError:
                continue
            vals[h] += amount
        else:
            try:
                vals[date.fromisoformat(when[:10])] += amount
            except ValueError:
                continue
    return labels, [round(vals[k]) for k in keys], keys


def _delta(cur, prev):
    return None if not prev else round((cur - prev) / prev * 100, 1)


def _payments(s, d1, d2):
    rows = s.search(M["payment"], [("paymentDate", ">=", d1.isoformat()), ("paymentDate", "<=", d2.isoformat()),
                                   ("statusSelect", "=", 1)],
                    ["amount", "paymentMode.name", "invoice.operationTypeSelect"], 2000)
    enc, dec = defaultdict(float), defaultdict(float)
    for r in rows:
        mode = r.get("paymentMode.name") or "?"
        op = r.get("invoice.operationTypeSelect")
        if op == INVOICE_SALE:
            enc[mode] += float(r.get("amount") or 0)
        elif op == INVOICE_PURCHASE:
            dec[mode] += float(r.get("amount") or 0)
    return enc, dec, sum(1 for r in rows if r.get("invoice.operationTypeSelect") == INVOICE_SALE)


def _cash(mode):
    return "esp" in mode.lower()


def _invoices(s):
    rows = s.search(M["invoice"], [("operationTypeSelect", "=", INVOICE_SALE), ("statusSelect", "=", INVOICE_VENTILATED),
                                   ("amountRemaining", ">", 0)],
                    ["invoiceId", "partner.fullName", "partner.mobilePhone", "partner.fixedPhone", "amountRemaining",
                     "dueDate", "saleOrder.saleOrderSeq"], 300, sort=["dueDate"])
    today = date.today()
    out = []
    for r in rows:
        due = r.get("dueDate")
        late = (today - date.fromisoformat(due)).days if due else 0
        out.append({"facture": r.get("invoiceId"), "client": r.get("partner.fullName"),
                    "telephone": r.get("partner.mobilePhone") or r.get("partner.fixedPhone"),
                    "reste": round(float(r.get("amountRemaining") or 0)), "echeance": due,
                    "retard": max(0, late), "commande": r.get("saleOrder.saleOrderSeq")})
    return out


def _stock_lines(s):
    """Stock actuel par article et par emplacement interne (Boutique, Réserve)."""
    products = s.search(M["product"], [("productTypeSelect", "=", "storable"), ("sellable", "=", True)],
                        ["code", "name"], 500)
    if not products:
        return []
    rows = s.search(M["stock_line"], [("product.id", "in", [p["id"] for p in products]),
                                      ("stockLocation.typeSelect", "!=", VIRTUAL)],
                    ["product", "stockLocation.name", "currentQty"], 2000)
    per = defaultdict(dict)
    for r in rows:
        if r.get("stockLocation.name") is None:
            continue
        per[(r.get("product") or {}).get("id")][r["stockLocation.name"]] = float(r.get("currentQty") or 0)
    return [{"id": p["id"], "code": p["code"], "nom": p["name"], "boutique": _num(per[p["id"]].get(SHOP, 0)),
             "reserve": _num(per[p["id"]].get(RESERVE, 0)), "total": _num(sum(per[p["id"]].values()))}
            for p in products]


def _watch(lines, role):
    """Articles à surveiller : rupture, à réassortir (Boutique basse, Réserve garnie), stock faible."""
    out = []
    for a in lines:
        if a["total"] <= 0:
            status, tone, action = "Rupture", "alert", _commander(a, role)
        elif a["boutique"] <= 2 and a["reserve"] > 0:
            qty = int(min(a["reserve"], max(1, LOW_STOCK - a["boutique"])))  # la Boutique jusqu'au seuil
            status, tone = "À réassortir", "wait"
            action = ({"type": "outil", "tool": "transferer_stock", "label": f"Transférer {qty}",
                       "args": {"article": a["code"], "quantite": qty}}
                      if role in ACTION_ROLES["transferer_stock"] else None)
        elif a["total"] <= LOW_STOCK:
            status, tone, action = "Stock faible", "wait", _commander(a, role)
        else:
            continue
        out.append({**{k: a[k] for k in ("code", "nom", "boutique", "reserve", "total")},
                    "statut": status, "tone": tone, "action": action})
    order = {"Rupture": 0, "À réassortir": 1, "Stock faible": 2}
    return sorted(out, key=lambda x: (order[x["statut"]], x["total"]))


def _commander(a, role):
    if role not in ACTION_ROLES["commander_fournisseur"]:
        return None
    return {"type": "outil", "tool": "commander_fournisseur", "label": "Commander",
            "args": {"article": a["code"], "quantite": 2 * LOW_STOCK}}


def _top(s, p, login=None):
    rows = s.search(M["order_line"], [("saleOrder.statusSelect", "in", [ORDER_CONFIRMED, ORDER_DONE]),
                                      ("saleOrder.confirmationDateTime", ">=", f"{p['debut']}T00:00:00"),
                                      ("saleOrder.confirmationDateTime", "<", f"{p['fin'] + timedelta(days=1)}T00:00:00")],
                    ["product.id", "product.code", "productName", "qty", "exTaxTotal"], 3000)
    agg = defaultdict(lambda: {"qte": 0.0, "ca_ht": 0.0})
    for r in rows:
        k = (r.get("product.id"), r.get("product.code") or "", r.get("productName"))
        agg[k]["qte"] += float(r.get("qty") or 0)
        agg[k]["ca_ht"] += float(r.get("exTaxTotal") or 0)
    return [{"id": k[0], "code": k[1], "nom": k[2], "qte": _num(v["qte"]), "ca_ht": round(v["ca_ht"])}
            for k, v in sorted(agg.items(), key=lambda kv: -kv[1]["ca_ht"])[:6]]


# ------------------------------------------------------------------ point d'entrée
def build(s, code, login):
    role = s.role
    blocks = ROLE_BLOCKS.get(role)
    if not blocks:
        return {"periode": None, "blocs": [], "indisponible": "Les reportings ne concernent pas ce rôle."}
    p = periode(code if code in PERIODES else "jour")
    margin = role in MARGIN_ROLES
    out = {"periode": {"code": p["code"], "titre": p["titre"], "sous_titre": p["sous_titre"],
                       "debut": p["debut"].isoformat(), "fin": p["fin"].isoformat()},
           "role": role, "blocs": blocks}

    need_orders = any(b in blocks for b in ("kpis", "serie", "vendeurs")) and role not in ("caisse", "compta",
                                                                                         "magasinier", "livreur")
    cur = prev = None
    if need_orders:
        cur = _safe(_orders, s, p["debut"], p["fin"], margin)
        prev = _safe(_orders, s, p["avant_debut"], p["avant_fin"], margin)
        if role == "vendeur" and cur is not None:
            cur, prev = _mine(cur, login), _mine(prev or [], login)
    money = money_prev = None
    if "encaissements" in blocks or role in CASH_ROLES:
        money = _safe(_payments, s, p["debut"], p["fin"])
        money_prev = _safe(_payments, s, p["avant_debut"], p["avant_fin"])
    invoices = _safe(_invoices, s) if "factures" in blocks else None
    stock = _safe(_stock_lines, s) if ("stock" in blocks or "top" in blocks) else None
    watch = _watch(stock, role) if stock is not None else None
    moves = _safe(mouvements_stock, s, p["debut"].isoformat(), p["fin"].isoformat()) if "mouvements" in blocks else None

    # ---- indicateurs
    kpis = []
    if cur is not None:
        ca, ca0 = sum(float(o.get("inTaxTotal") or 0) for o in cur), sum(float(o.get("inTaxTotal") or 0) for o in prev or [])
        n, n0 = len(cur), len(prev or [])
        _, spark, _ = _series(cur, p, "cur")
        mine = role == "vendeur"
        kpis += [{"key": "ca", "label": "Mes ventes TTC" if mine else "Ventes TTC", "icon": "chart", "tone": "blue",
                  "value": round(ca), "unit": "FCFA", "delta": _delta(ca, ca0), "spark": spark},
                 {"key": "commandes", "label": "Mes commandes" if mine else "Commandes", "icon": "cart", "tone": "violet",
                  "value": n, "delta": _delta(n, n0)},
                 {"key": "panier", "label": "Mon panier moyen" if mine else "Panier moyen", "icon": "basket",
                  "tone": "blue", "value": round(ca / n) if n else 0, "unit": "FCFA",
                  "delta": _delta(ca / n, ca0 / n0) if n and n0 else None}]
        if margin:
            m = sum(float(o.get("totalGrossMargin") or 0) for o in cur)
            ht = sum(float(o.get("exTaxTotal") or 0) for o in cur)
            kpis.append({"key": "marge", "label": "Marge brute", "icon": "trend", "tone": "green", "value": round(m),
                         "unit": "FCFA", "note": f"{m / ht * 100:.0f} % du HT" if ht else None, "restreint": True})
        elif mine:
            everyone = _safe(_orders, s, p["debut"], p["fin"], False) or []
            tot = sum(float(o.get("inTaxTotal") or 0) for o in everyone)
            kpis.append({"key": "part", "label": "Ma part des ventes", "icon": "users", "tone": "orange",
                         "value": round(ca / tot * 100) if tot else 0, "unit": "%", "note": "de toutes les ventes"})
    if role in ("caisse", "compta") and money is not None:
        enc, dec, nb = money
        enc0 = sum((money_prev or ({}, {}, 0))[0].values())
        kpis += [{"key": "encaisse", "label": "Encaissé", "icon": "coins", "tone": "green", "value": round(sum(enc.values())),
                  "unit": "FCFA", "delta": _delta(sum(enc.values()), enc0)},
                 {"key": "paiements", "label": "Paiements", "icon": "receipt", "tone": "violet", "value": nb,
                  "note": f"{len(enc)} mode{'s' if len(enc) > 1 else ''}" if enc else None}]
        if invoices is not None:
            kpis.append({"key": "du", "label": "Reste à encaisser", "icon": "receipt", "tone": "orange",
                         "value": sum(i["reste"] for i in invoices), "unit": "FCFA",
                         "note": f"{len(invoices)} facture{'s' if len(invoices) > 1 else ''}"})
        kpis.append({"key": "decaisse", "label": "Payé aux fournisseurs", "icon": "out", "tone": "orange",
                     "value": round(sum(dec.values())), "unit": "FCFA"})
    if role in ("magasinier", "livreur") and watch is not None:
        rupt = sum(1 for w in watch if w["statut"] == "Rupture")
        reas = sum(1 for w in watch if w["statut"] == "À réassortir")
        kpis += [{"key": "rupture", "label": "En rupture", "icon": "warn", "tone": "red", "value": rupt,
                  "unit": "article" + ("s" if rupt > 1 else "")},
                 {"key": "reassort", "label": "À réassortir", "icon": "swap", "tone": "orange", "value": reas,
                  "unit": "article" + ("s" if reas > 1 else ""), "note": "depuis la Réserve"}]
        if moves is not None:
            sorties = sum(m["quantite"] for m in moves["mouvements"] if m["type"] == "sortie")
            entrees = sum(m["quantite"] for m in moves["mouvements"] if m["type"] == "entrée")
            kpis += [{"key": "sorties", "label": "Sorties", "icon": "out", "tone": "violet", "value": _num(sorties),
                      "unit": "pièces"},
                     {"key": "entrees", "label": "Entrées", "icon": "in", "tone": "green", "value": _num(entrees),
                      "unit": "pièces"}]
    out["kpis"] = kpis

    # ---- graphique
    if "serie" in blocks and cur is not None:
        labels, vals, keys = _series(cur, p, "cur")
        _, vals0, _ = _series(prev or [], p, "prev")
        vals0 = (vals0 + [0] * len(vals))[:len(vals)]
        best = max(range(len(vals)), key=lambda i: vals[i]) if any(vals) else None
        if best is None:
            tip = "Aucune vente sur la période."
        elif p["pas"] == "heure":
            tip = f"Pic à {labels[best]} : {_m(vals[best])} FCFA"
        else:
            k = keys[best]
            tip = f"Meilleur jour : {JOURS[k.weekday()]} {k.day}, {_m(vals[best])} FCFA"
        out["serie"] = {"titre": ("Mes ventes" if role == "vendeur" else
                                  "Ventes par heure" if p["pas"] == "heure" else "Ventes par jour"),
                        "labels": labels, "cur": vals, "prev": vals0, "meilleur": best, "info": tip}

    # ---- encaissements
    if "encaissements" in blocks and money is not None:
        enc, dec, nb = money
        modes = [{"mode": k, "montant": round(v)} for k, v in sorted(enc.items(), key=lambda kv: -kv[1])]
        e = {"modes": modes, "total": round(sum(enc.values())), "paiements": nb,
             "decaisse": round(sum(dec.values()))}
        if p["code"] == "jour":
            cash_in = sum(v for k, v in enc.items() if _cash(k))
            cash_out = sum(v for k, v in dec.items() if _cash(k))
            e["caisse"] = {"encaisse_especes": round(cash_in), "paye_especes": round(cash_out),
                           "attendu": round(cash_in - cash_out),
                           "par_mode": modes, "action": {"type": "cloture", "label": "Clôturer"}
                           if role in ACTION_ROLES["cloture"] else None}
        out["encaissements"] = e

    # ---- factures à encaisser
    if invoices is not None:
        buckets = [("À échéance", lambda r: r == 0, "ok"), ("1 à 30 j", lambda r: 0 < r <= 30, "wait"),
                   ("+ 30 j", lambda r: r > 30, "alert")]
        can = role in ACTION_ROLES["relancer"]
        out["factures"] = {
            "total": sum(i["reste"] for i in invoices), "nombre": len(invoices),
            "tranches": [{"label": lb, "montant": sum(i["reste"] for i in invoices if f(i["retard"])),
                          "nombre": sum(1 for i in invoices if f(i["retard"])), "tone": t} for lb, f, t in buckets],
            "lignes": [{**i, "action": {"type": "relancer", "label": "Relancer"} if can and i.get("telephone") else None}
                       for i in sorted(invoices, key=lambda i: -i["retard"])[:5]]}

    # ---- meilleures ventes
    if "top" in blocks:
        top = _safe(_top, s, p)
        if top is not None:
            shop = {a["id"]: a["boutique"] for a in stock or []}
            out["top"] = [{**t, "boutique": shop.get(t["id"])} for t in top]

    if "stock" in blocks and watch is not None:
        out["stock"] = watch[:6]
        out["stock_total"] = len(watch)

    if "vendeurs" in blocks and cur is not None:
        by = defaultdict(lambda: [0, 0.0])
        for o in cur:
            k = o.get("salespersonUser.name") or o.get("createdBy.name") or "?"
            by[k][0] += 1
            by[k][1] += float(o.get("inTaxTotal") or 0)
        out["vendeurs"] = [{"nom": k, "commandes": v[0], "montant": round(v[1])}
                           for k, v in sorted(by.items(), key=lambda kv: -kv[1][1])]

    if moves is not None:
        out["mouvements"] = {"nombre": moves["nombre"], "lignes": moves["mouvements"][:8]}

    out["essentiel"] = _essentiel(role, p, out, watch, invoices)
    return out


def _essentiel(role, p, out, watch, invoices):
    """Trois ou quatre constats, du plus urgent au moins urgent, chacun avec son action quand il y en a une."""
    items = []
    if out.get("encaissements", {}).get("caisse") and role in CASH_ROLES:
        c = out["encaissements"]["caisse"]
        items.append({"tone": "green", "icon": "cash", "titre": f"{_m(c['attendu'])} FCFA en espèces à compter",
                      "texte": (f"{_m(c['encaisse_especes'])} encaissés − {_m(c['paye_especes'])} payés aux fournisseurs."
                                if c["paye_especes"] else "Encaissements en espèces du jour, aucun paiement fournisseur."),
                      "action": c.get("action")})
    for w in (watch or [])[:3]:
        if role in ("caisse", "compta"):
            break
        if w["statut"] == "À réassortir":
            items.append({"tone": "orange", "icon": "swap", "titre": f"{w['nom']} : {_m(w['boutique'])} en Boutique",
                          "texte": f"{_m(w['reserve'])} en Réserve." + ("" if w["action"] else " À transférer par le magasinier."),
                          "action": w["action"]})
        elif w["statut"] == "Rupture":
            items.append({"tone": "red", "icon": "warn", "titre": f"{w['nom']} en rupture",
                          "texte": "À ne pas promettre aux clients pour l'instant." if role == "vendeur"
                          else "Plus aucune pièce, ni en Boutique ni en Réserve.", "action": w["action"]})
        elif w["statut"] == "Stock faible" and len(items) < 3:
            items.append({"tone": "orange", "icon": "box", "titre": f"{w['nom']} : plus que {_m(w['total'])}",
                          "texte": f"Boutique {_m(w['boutique'])} · Réserve {_m(w['reserve'])}.", "action": w["action"]})
    if invoices and role in CASH_ROLES | {"gerant"}:
        late = [i for i in invoices if i["retard"] > 30]
        today = [i for i in invoices if i["echeance"] == date.today().isoformat()]
        if late:
            big = max(late, key=lambda i: i["reste"])
            items.append({"tone": "orange", "icon": "receipt",
                          "titre": f"{len(late)} facture{'s' if len(late) > 1 else ''} en retard de plus de 30 jours",
                          "texte": f"{_m(sum(i['reste'] for i in late))} FCFA, dont {big['client']} ({_m(big['reste'])}).",
                          "action": {"type": "voir", "bloc": "factures", "label": "Voir"}})
        if today:
            items.append({"tone": "orange", "icon": "receipt",
                          "titre": f"{len(today)} facture{'s' if len(today) > 1 else ''} à échéance aujourd'hui",
                          "texte": f"{_m(sum(i['reste'] for i in today))} FCFA à encaisser.",
                          "action": {"type": "voir", "bloc": "factures", "label": "Voir"}})
    ca = next((k for k in out.get("kpis", []) if k["key"] == "ca"), None)
    if ca and ca.get("delta") is not None and abs(ca["delta"]) >= 1:
        up = ca["delta"] > 0
        items.append({"tone": "green" if up else "red", "icon": "trend",
                      "titre": f"{'Mes ventes' if role == 'vendeur' else 'Ventes'} en {'hausse' if up else 'baisse'} "
                               f"de {abs(ca['delta']):.0f} %",
                      "texte": out.get("serie", {}).get("info") or "Par rapport à la période d'avant.", "action": None})
    if not items:
        items.append({"tone": "green", "icon": "check", "titre": "Rien d'urgent",
                      "texte": "Pas de rupture, pas de facture en retard sur la période.", "action": None})
    return items[:4]


def _m(x):
    return f"{float(x or 0):,.0f}".replace(",", " ")
