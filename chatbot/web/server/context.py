"""Panneau de contexte : fiche d'un article ou d'une commande citée dans la conversation.

Lecture seule, sans le modèle, avec les MÊMES outils que la conversation, filtrés par rôle (registry.call +
pour_role) : rien de plus n'est visible ici que dans le chat. Le vendeur ne voit jamais coût, PMP ni marge
(aucun de ces outils ne les renvoie)."""
import json
from datetime import date, timedelta

from dlec_tools.lecture import LOW_STOCK
from dlec_tools.registry import call, pour_role

from . import cards as C
from .labels import SELL_ROLES, STOCK_ROLES


def _tool(s, name, **args):
    """Appelle un outil permis au rôle ; None si l'outil est refusé ou renvoie une erreur."""
    outils = pour_role(s.role)
    if name not in {f.__name__ for f in outils}:
        return None
    res = json.loads(call(s, name, args, outils))
    return None if isinstance(res, dict) and "erreur" in res else res


def _qty(x):
    try:
        return float(str(x).replace(" ", "").replace(" ", "").replace(",", "."))
    except (TypeError, ValueError):
        return 0.0


def article(s, code):
    stock = _tool(s, "stock_article", produit=code)
    if not stock or "article" not in stock:
        return None
    code, _, name = stock["article"].partition(" – ")
    found = (_tool(s, "rechercher_article", texte=code, limite=5) or {}).get("articles") or []
    info = next((a for a in found if a.get("code") == code), found[0] if found else {})
    per = stock.get("par_emplacement") or {}
    reserved = sum(max(0.0, _qty(v.get("actuel")) - _qty(v.get("previsionnel"))) for v in per.values())
    today = date.today()
    sold = {}
    for days in (7, 30):
        top = _tool(s, "meilleures_ventes", debut=(today - timedelta(days=days - 1)).isoformat(),
                    fin=today.isoformat(), limite=200) or {}
        row = next((r for r in top.get("classement", []) if r["article"].split(" – ")[0] == code), None)
        sold[days] = {"qty": row["quantite"] if row else 0, "amount": row["ca_ht"] if row else None}
    moves = []
    if s.role in STOCK_ROLES:
        mv = _tool(s, "mouvements_stock", debut=(today - timedelta(days=60)).isoformat(),
                   fin=today.isoformat(), produit=code) or {}
        moves = [{"date": m.get("date"), "document": m.get("document"), "type": m.get("type"),
                  "qty": m.get("quantite"), "from": m.get("de"), "to": m.get("vers"), "party": m.get("tiers")}
                 for m in (mv.get("mouvements") or [])[:10]]
    total = _qty(stock.get("total"))
    actions = []
    if s.role in SELL_ROLES and total > 0:
        actions.append({"label": "Nouvelle vente", "message": f"Nouvelle vente : 1 {code} pour le client ",
                        "prefill": True})
    return {
        "kind": "article", "code": code, "name": name or info.get("nom"), "category": info.get("categorie"),
        "unit": stock.get("unite"), "price": info.get("prix_vente"), "stock": stock.get("total"),
        "reserved": reserved, "low": total <= LOW_STOCK, "alert": stock.get("alerte"),
        "locations": [{"location": k, "qty": v.get("actuel")} for k, v in per.items()],
        "sold7": sold[7], "sold30": sold[30], "moves": moves, "actions": actions,
    }


def commande(s, numero):
    det = _tool(s, "detail_commande", numero=numero)
    if not det:
        return None
    track = C.sale_tracking("detail_commande", det, s, None) or {}
    return {
        "kind": "commande", "code": det.get("numero"), "name": det.get("client"), "status": det.get("statut"),
        "delivery": det.get("livraison"), "invoicing": det.get("facturation"), "seller": det.get("vendeur"),
        "date": det.get("date"), "lines": det.get("lignes") or [], "total_ht": det.get("total_ht"),
        "tva": det.get("tva"), "total_ttc": det.get("total_ttc"), "invoiced": det.get("deja_facture"),
        "steps": track.get("steps") or [], "info": track.get("info"), "actions": track.get("actions") or [],
    }


def build(s, kind, code):
    code = str(code or "").strip()[:40]
    if not code:
        return None
    if kind == "article":
        return article(s, code)
    if kind == "commande":
        return commande(s, code.upper())
    return None
