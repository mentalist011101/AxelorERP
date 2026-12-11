"""Du résultat JSON d'un outil à une carte typée pour le front. Le modèle ne fabrique aucune carte : il les commente.

Types : chiffres, stock, liste, confirmation, suivi (vente en 5 étapes), installation (7 étapes), erreur.
La carte de suivi relit la commande dans Axelor, avec la session de l'utilisateur."""
import json
import re
import uuid
from datetime import date

from dlec_tools.ecriture import CASH_ROLES, M, _own
from dlec_tools.lecture import LOW_STOCK, _money
from dlec_tools.session import AxelorError

from .labels import CONFIRM_LABEL, humanize_error

JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
        "novembre", "décembre"]
STEP_LABELS = {"applications": "Applications Axelor", "societe": "Société, droits, utilisateurs",
               "plan": "Plan comptable SYSCOHADA", "referentiel": "Référentiel et articles",
               "modules": "Configurations des modules", "familles": "Familles comptables",
               "stock": "Stock de départ"}
SALE_TOOLS = {"creer_devis", "confirmer_commande", "reserver_articles", "realiser_livraison", "generer_facture",
              "valider_facture", "enregistrer_paiement", "detail_commande"}


def _id():
    return uuid.uuid4().hex[:10]


def _jour(iso):
    try:
        d = date.fromisoformat(str(iso)[:10])
    except ValueError:
        return str(iso)
    return f"{JOURS[d.weekday()].capitalize()} {d.day} {MOIS[d.month - 1]}"


def _periode(text):
    """« 2026-12-01 → 2026-12-10 » → « du 1 décembre au 10 décembre »."""
    parts = [p.strip() for p in str(text or "").split("→")]
    if len(parts) == 2 and parts[0] == parts[1]:
        return _jour(parts[0])
    if len(parts) == 2:
        return f"Du {_jour(parts[0]).split(' ', 1)[1]} au {_jour(parts[1]).split(' ', 1)[1]}"
    return text


def _amount(text):
    """« 405 452 FCFA » → 405452.0"""
    digits = re.sub(r"[^\d,.-]", "", str(text or "")).replace(",", ".")
    try:
        return float(digits or 0)
    except ValueError:
        return 0.0


def _art(article):
    """Référence d'un article pour le panneau de contexte : « VEL-001 – Vélo » → {article, VEL-001}."""
    code = str(article or "").split(" – ")[0].strip()
    return {"kind": "article", "code": code} if code else None


def _bare(text):
    """Montant sans l'unité (l'unité est dans l'en-tête de la carte)."""
    return str(text or "").replace(" FCFA", "").strip()


def _ref(record):
    return record.get("id") if isinstance(record, dict) else None


# ------------------------------------------------------------------ cartes par outil
def build(tool, args, raw, session, conv):
    """Cartes produites par un appel d'outil (souvent une, parfois aucune)."""
    try:
        res = json.loads(raw)
    except ValueError:
        return []
    if not isinstance(res, dict):
        return []
    if "erreur" in res:
        title, text, hint = humanize_error(res["erreur"], tool)
        return [{"id": _id(), "type": "erreur", "title": title, "text": text, "hint": hint}]
    if res.get("a_confirmer"):
        return [confirmation(tool, res)]
    if "precision_demandee" in res:
        return [{"id": _id(), "type": "liste", "title": res["precision_demandee"], "rows": [
            {"primary": c, "action": {"label": "Choisir", "message": f"Chez {c}" if res.get("parametre") == "fournisseur"
                                      else f"Stock de {c.split(' – ')[0]}"}}
            for c in res.get("choix", [])]}]
    fn = BUILDERS.get(tool)
    cards = fn(res, session, conv) if fn else []
    if tool in SALE_TOOLS and tool != "detail_commande" and res.get("fait"):
        track = sale_tracking(tool, res, session, conv)
        if track:
            cards.append(track)
    return cards


def confirmation(tool, res):
    lines, notes, totals = [], [], None
    for d in res.get("details") or []:
        m = re.match(r"^(\d+(?:[.,]\d+)?) × (\S+) (.+) à ([\d  ]+) FCFA HT$", d)
        t = re.match(r"^Total estimé : ([\d  ]+) FCFA HT, environ ([\d  ]+) FCFA TTC$", d)
        if m:
            qty = float(m.group(1).replace(",", "."))
            price = _amount(m.group(4))
            lines.append({"label": f"{m.group(2)} · {m.group(3)}", "qty": m.group(1),
                          "amount": _bare(_money(qty * price))})
        elif t:
            ht, ttc = _amount(t.group(1)), _amount(t.group(2))
            totals = {"ht": _bare(_money(ht)), "tva": _bare(_money(ttc - ht)), "ttc": _money(ttc), "estimate": True}
        else:
            notes.append(d)
    title = res.get("resume", "")
    m = re.match(r"^Devis pour (.+)$", title)
    if m:
        title = f"Devis · {m.group(1)}"
    return {"id": _id(), "type": "confirmation", "tool": tool, "title": title, "lines": lines,
            "notes": notes[:12], "more": max(0, len(notes) - 12), "totals": totals,
            "confirm_label": CONFIRM_LABEL.get(tool, "Confirmer")}


def _ventes(res, s, conv):
    n = res.get("nombre_commandes") or 0
    ttc = _amount(res.get("total_ttc"))
    items = [{"label": "Commandes", "value": str(n)},
             {"label": "CA TTC", "value": _bare(res.get("total_ttc"))},
             {"label": "Panier moyen", "value": _bare(_money(ttc / n)) if n else "–"}]
    for mode, amount in (res.get("encaisse_par_mode") or {}).items():
        items.append({"label": mode, "value": _bare(amount)})
    items.append({"label": "Total encaissé", "value": _bare(res.get("total_encaisse")), "tone": "done"})
    return [{"id": _id(), "type": "chiffres", "title": "Ventes", "accent": "vert", "date": _jour(res.get("jour")),
             "unit": "FCFA", "items": items}]


def _marge(res, s, conv):
    return [{"id": _id(), "type": "chiffres", "title": "Bénéfice", "accent": "orange",
             "date": _periode(res.get("periode")), "unit": "FCFA", "items": [
                 {"label": "Commandes", "value": str(res.get("commandes", 0))},
                 {"label": "CA HT", "value": _bare(res.get("ca_ht"))},
                 {"label": "Marge brute", "value": _bare(res.get("marge_brute")), "tone": "done"},
                 {"label": "Taux de marge", "value": res.get("taux_marge") or "–"}]}]


def _meilleures(res, s, conv):
    rows = [{"primary": r["article"], "secondary": f"{r['quantite']} vendu(s)", "value": r["ca_ht"],
             "ref": _art(r["article"])} for r in res.get("classement", [])]
    return [{"id": _id(), "type": "liste", "title": "Meilleures ventes (CA HT)",
             "subtitle": _periode(res.get("periode")), "rows": rows, "empty": "Aucune vente sur la période."}]


def _stock(res, s, conv):
    per = res.get("par_emplacement") or {}
    top = max([float(v.get("actuel") or 0) for v in per.values()] + [1])
    rows = []
    for loc, v in sorted(per.items()):
        q = float(v.get("actuel") or 0)
        rows.append({"location": loc, "qty": v.get("actuel"), "future": v.get("previsionnel"),
                     "ratio": max(0.0, min(1.0, q / top)),
                     "alert": "rupture" if q <= 0 else ("stock faible" if q <= LOW_STOCK else None)})
    return [{"id": _id(), "type": "stock", "title": res.get("article"), "total": res.get("total"),
             "unit": res.get("unite"), "rows": rows, "alert": res.get("alerte"), "ref": _art(res.get("article"))}]


def _ruptures(res, s, conv):
    rows = [{"primary": f"{r['code']} · {r['nom']}", "value": "rupture", "tone": "alert",
             "action": {"label": "Voir le stock", "message": f"Quel est le stock de {r['code']} ?"},
             "ref": _art(r["code"])} for r in res.get("ruptures", [])]
    rows += [{"primary": f"{r['code']} · {r['nom']}", "value": f"{r['stock']} en stock", "tone": "wait",
              "action": {"label": "Voir le stock", "message": f"Quel est le stock de {r['code']} ?"},
              "ref": _art(r["code"])} for r in res.get("stock_faible", [])]
    return [{"id": _id(), "type": "liste", "title": "Articles à surveiller",
             "subtitle": f"Seuil : {res.get('seuil')}", "rows": rows, "empty": "Aucun article en rupture ni en stock faible."}]


def _impayees(res, s, conv):
    cash = s.role in CASH_ROLES
    rows = []
    for f in res.get("factures", []):
        late = f.get("retard_jours") or 0
        rows.append({"primary": f"{f['facture']} · {f['client']}",
                     "secondary": (f"en retard de {late} j" if late else f"échéance {f.get('echeance') or '–'}"),
                     "value": f["reste_a_payer"], "tone": "alert" if late else "wait",
                     "action": {"label": "Encaisser", "message": f"Encaisse la facture {f['facture']}"} if cash else None,
                     "ref": {"kind": "commande", "code": f["commande"]} if f.get("commande") else None})
    return [{"id": _id(), "type": "liste", "title": "Factures à encaisser", "rows": rows,
             "footer": f"Total dû : {res.get('total_du')}", "empty": "Aucune facture à encaisser."}]


def _articles(res, s, conv):
    rows = [{"primary": f"{a['code']} · {a['nom']}", "secondary": a.get("categorie"),
             "value": a.get("prix_vente"),
             "extra": None if a.get("stock_total") is None else f"stock {a['stock_total']}",
             "action": {"label": "Voir le stock", "message": f"Quel est le stock de {a['code']} ?"},
             "ref": _art(a["code"])} for a in res.get("articles", [])]
    return [{"id": _id(), "type": "liste", "title": "Articles", "rows": rows, "empty": "Aucun article trouvé."}]


def _clients(res, s, conv):
    rows = [{"primary": c["nom"], "secondary": " · ".join(x for x in (c.get("telephone"), c.get("ville")) if x)}
            for c in res.get("clients", [])]
    return [{"id": _id(), "type": "liste", "title": "Clients", "rows": rows, "empty": "Aucun client trouvé."}]


def _mouvements(res, s, conv):
    rows = [{"primary": f"{m.get('document')} · {m.get('article')}",
             "secondary": f"{_jour(m.get('date'))} · {m.get('de')} → {m.get('vers')}",
             "value": f"{'−' if m.get('type') == 'sortie' else '+'}{m.get('quantite')}",
             "tone": "alert" if m.get("type") == "sortie" else "done"} for m in res.get("mouvements", [])]
    return [{"id": _id(), "type": "liste", "title": "Mouvements de stock", "subtitle": _periode(res.get("periode")),
             "rows": rows, "empty": "Aucun mouvement sur la période."}]


def _detail(res, s, conv):
    track = sale_tracking("detail_commande", res, s, conv)
    return [track] if track else []


def _installation(res, s, conv):
    steps = res.get("etapes") or []
    conv.install = {"societe": res.get("societe") or conv.install.get("societe"),
                    "steps": {e["etape"]: e.get("etat") for e in steps}}
    return [install_card(conv)]


def _appliquer(res, s, conv):
    if conv.install.get("steps") is not None and res.get("etape") in conv.install["steps"]:
        if res.get("etat") == "déjà en place" or res.get("verification") == "en place":
            conv.install["steps"][res["etape"]] = "en place"
        return [install_card(conv)]
    label = STEP_LABELS.get(res.get("etape"), res.get("etape"))
    ok = res.get("etat") == "déjà en place" or res.get("verification") == "en place"
    return [{"id": _id(), "type": "chiffres", "title": f"Étape « {label} »", "accent": "violet",
             "date": "", "items": [{"label": "Résultat", "value": "en place" if ok else res.get("verification", "?"),
                                    "tone": "done" if ok else "wait"}]
             + [{"label": k, "value": str(v)} for k, v in (res.get("ecrit") or {}).items()][:8]}]


def _inventaires(res, s, conv):
    rows = [{"primary": f"{i.get('emplacement')}", "secondary": i.get("numero"),
             "value": "validé" if i.get("valide") else "non validé", "tone": "done" if i.get("valide") else "alert"}
            for i in res.get("inventaires", [])]
    return [{"id": _id(), "type": "liste", "title": "Inventaires de départ", "rows": rows}]


def install_card(conv):
    states = conv.install.get("steps") or {}
    steps, current_found = [], False
    for key, etat in states.items():
        if etat == "en place":
            st = "done"
        elif etat == "erreur":
            st = "error"
        elif not current_found:
            st, current_found = "current", True
        else:
            st = "todo"
        steps.append({"key": key, "label": STEP_LABELS.get(key, key), "state": st, "detail": etat})
    done = sum(1 for x in steps if x["state"] == "done")
    return {"id": _id(), "type": "installation", "title": f"Installation de {conv.install.get('societe') or 'la société'}",
            "done": done, "total": len(steps), "steps": steps}


def _transfert(res, s, conv):
    """Après un transfert : le stock de l'article relu dans Axelor, par emplacement."""
    from dlec_tools.lecture import stock_article
    code = str(res.get("article") or "").split(" – ")[0]
    try:
        return _stock(stock_article(s, code), s, conv) if code else []
    except AxelorError:
        return []


BUILDERS = {"ventes_du_jour": _ventes, "marge_periode": _marge, "meilleures_ventes": _meilleures,
            "stock_article": _stock, "articles_en_rupture": _ruptures, "factures_impayees": _impayees,
            "rechercher_article": _articles, "rechercher_client": _clients, "mouvements_stock": _mouvements,
            "detail_commande": _detail, "etat_installation": _installation, "simuler_installation": _installation,
            "appliquer_etape": _appliquer, "valider_inventaires": _inventaires,
            "transferer_stock": _transfert}


# ------------------------------------------------------------------ suivi de vente
def _order_from_result(tool, res, s):
    """Retrouve la commande concernée par le résultat d'un outil de vente."""
    def by(field, value):
        rows = s.search(M["order"], [(field, "=", value), _own(s)], ["id"], 1)
        return rows[0]["id"] if rows else None

    if tool == "creer_devis":
        m = re.match(r"#(\d+)", str(res.get("ref_outil", "")))
        return int(m.group(1)) if m else None
    if tool == "generer_facture":
        return by("saleOrderSeq", res.get("commande"))
    if tool in ("confirmer_commande", "reserver_articles"):
        return by("saleOrderSeq", res.get("commande"))
    if tool == "detail_commande":
        return by("saleOrderSeq", res.get("numero"))
    if tool == "realiser_livraison":
        mv = s.search(M["move"], [("stockMoveSeq", "=", res.get("livraison")), _own(s)], ["origin"], 1)
        return by("saleOrderSeq", mv[0].get("origin")) if mv and mv[0].get("origin") else None
    if tool in ("generer_facture", "valider_facture", "enregistrer_paiement"):
        ref = str(res.get("facture", ""))
        m = re.match(r"#(\d+)", ref)
        crit = [("id", "=", int(m.group(1)))] if m else [("invoiceId", "=", ref)]
        inv = s.search(M["invoice"], crit + [_own(s)], ["saleOrder"], 1)
        return _ref(inv[0].get("saleOrder")) if inv else None
    return None


def sale_tracking(tool, res, s, conv):
    try:
        oid = _order_from_result(tool, res, s)
        if not oid:
            return None
        o = s.search(M["order"], [("id", "=", oid)], ["saleOrderSeq", "clientPartner.fullName", "statusSelect",
                                                       "deliveryState", "inTaxTotal"], 1)[0]
        seq = o.get("saleOrderSeq")
        moves = s.search(M["move"], [("origin", "=", seq), _own(s)], ["stockMoveSeq", "statusSelect"], 5) if seq else []
        invs = s.search(M["invoice"], [("saleOrder.id", "=", oid), ("statusSelect", "!=", 4)],
                        ["invoiceId", "statusSelect", "amountRemaining", "inTaxTotal"], 5, sort=["-id"])
    except AxelorError:
        return None
    client = o.get("clientPartner.fullName") or ""
    # Jamais d'identifiant interne à l'écran : un brouillon est « le devis brouillon de <client> ».
    ref = seq or f"le devis brouillon de {client}".strip()
    inv = invs[0] if invs else None
    done = [True,
            (o.get("statusSelect") or 0) >= 3,
            o.get("deliveryState") == 3 or any(m.get("statusSelect") == 3 for m in moves),
            bool(inv and inv.get("statusSelect") == 3),
            bool(inv and inv.get("statusSelect") == 3 and float(inv.get("amountRemaining") or 0) <= 0)]
    labels = ["Devis", "Commande", "Livraison", "Facture", "Paiement"]
    current = next((i for i, d in enumerate(done) if not d), None)
    steps = [{"label": l, "state": "done" if done[i] else ("current" if i == current else "todo")}
             for i, l in enumerate(labels)]
    cash = s.role in CASH_ROLES
    info, actions = None, []
    if current == 1:
        info = "Devis enregistré en brouillon : la commande attend votre confirmation."
        actions = [{"label": "Confirmer la commande", "message": f"Confirme {ref}" if not seq
                    else f"Confirme la commande {ref}", "primary": True}]
    elif current == 2:
        bl = next((m["stockMoveSeq"] for m in moves if m.get("statusSelect") == 2), None)
        info = (f"Bon de livraison {bl} prêt : la sortie de la Boutique attend votre accord." if bl
                else "La livraison n'est pas encore prête.")
        if bl:
            actions = [{"label": "Valider la sortie", "message": f"Réalise la livraison {bl}", "primary": True}]
    elif current == 3:
        if not inv:
            info = "Articles livrés : la facture reste à générer."
            actions = [{"label": "Générer la facture", "message": f"Génère la facture de la commande {ref}",
                        "primary": True}]
        elif cash:
            info = f"Facture brouillon de {_money(inv.get('inTaxTotal'))} : elle attend votre validation."
            actions = [{"label": "Valider la facture", "message": f"Valide la facture de la commande {ref}",
                        "primary": True}]
        else:
            info = "Facture brouillon créée : la caisse la valide puis l'encaisse."
    elif current == 4:
        info = f"Facture {inv.get('invoiceId')} validée : reste {_money(inv.get('amountRemaining'))} à encaisser."
        if cash:
            actions = [{"label": "Espèces", "message": f"Encaisse la facture {inv.get('invoiceId')} en espèces",
                        "primary": True},
                       {"label": "MTN MoMo", "message": f"Encaisse la facture {inv.get('invoiceId')} par MTN MoMo"}]
    else:
        info = f"Vente terminée : facture {inv.get('invoiceId')} payée."
    if conv is not None:
        conv.last_sale = seq or f"#{oid}"
    title = f"Vente {seq} · {client}" if seq else f"Devis brouillon · {client}"
    return {"id": _id(), "type": "suivi", "title": title.strip(" ·"),
            "amount": _money(o.get("inTaxTotal")), "steps": steps, "info": info, "actions": actions,
            "ref": {"kind": "commande", "code": seq} if seq else None}
