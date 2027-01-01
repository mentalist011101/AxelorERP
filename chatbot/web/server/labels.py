"""Textes de l'interface produits par le serveur : libellés des appels d'outils, suggestions, raccourcis par rôle,
et reformulation des erreurs. Tout est en français, sans rien d'inventé sur les données."""
import re

# Libellé de l'évènement « status » pendant un appel d'outil
STATUS = {
    "rechercher_article": "Recherche de l'article",
    "stock_article": "Lecture du stock par emplacement",
    "articles_en_rupture": "Recherche des articles en rupture ou en stock faible",
    "mouvements_stock": "Lecture des entrées et sorties de stock",
    "ventes_du_jour": "Lecture des ventes et encaissements du jour",
    "meilleures_ventes": "Classement des meilleures ventes",
    "detail_commande": "Lecture de la commande",
    "factures_impayees": "Recherche des factures à encaisser",
    "rechercher_client": "Recherche du client",
    "marge_periode": "Calcul du chiffre d'affaires et de la marge",
    "prix_de_revient": "Calcul du prix de revient",
    "creer_client": "Préparation de la fiche client",
    "creer_devis": "Recherche du client et calcul du devis",
    "confirmer_commande": "Confirmation de la commande",
    "reserver_articles": "Réservation du stock",
    "realiser_livraison": "Préparation de la livraison",
    "generer_facture": "Préparation de la facture",
    "valider_facture": "Validation de la facture",
    "enregistrer_paiement": "Préparation de l'encaissement",
    "transferer_stock": "Préparation du transfert de stock",
    "commander_fournisseur": "Préparation de la commande fournisseur",
    "rechercher_fournisseur": "Recherche du fournisseur",
    "factures_fournisseur": "Lecture des factures du fournisseur",
    "creer_facture_fournisseur": "Préparation de la facture fournisseur",
    "etat_installation": "Vérification des étapes de l'installation",
    "preparer_societe": "Préparation de la société",
    "definir_stock_initial": "Préparation du stock de départ",
    "simuler_installation": "Simulation de l'installation",
    "appliquer_etape": "Application de l'étape",
    "valider_inventaires": "Validation des inventaires",
}

# Bouton principal d'une carte de confirmation, selon l'outil
CONFIRM_LABEL = {
    "creer_client": "Créer le client",
    "creer_devis": "Confirmer la vente",
    "confirmer_commande": "Confirmer la commande",
    "reserver_articles": "Réserver",
    "realiser_livraison": "Valider la sortie",
    "generer_facture": "Générer la facture",
    "valider_facture": "Valider la facture",
    "enregistrer_paiement": "Encaisser",
    "transferer_stock": "Transférer",
    "commander_fournisseur": "Commander",
    "creer_facture_fournisseur": "Saisir la facture",
    "preparer_societe": "Préparer la société",
    "definir_stock_initial": "Enregistrer le stock",
    "appliquer_etape": "Appliquer l'étape",
    "valider_inventaires": "Valider les inventaires",
}

# Section « Espace » de la barre latérale : (clé du compteur, libellé, icône, message envoyé).
# Le compteur vient de /api/home (articles à surveiller, factures à encaisser).
SPACE = {
    "stock": ("stock", "Stock", "package", "Quels articles sont en rupture ou en stock faible ?"),
    "ventes": (None, "Ventes", "chart-bar", "Combien on a vendu aujourd'hui ?"),
    "factures": ("factures", "Factures", "receipt", "Quelles factures restent à encaisser ?"),
    "benefice": (None, "Bénéfice", "trend-up", "Quel bénéfice ce mois-ci ?"),
    "installation": (None, "Installation", "list-checks", "Où en est l'installation ?"),
}
SPACES = {
    "vendeur": ["stock", "ventes"],
    "caisse": ["factures", "ventes"],
    "compta": ["factures", "ventes"],
    "gerant": ["ventes", "stock", "factures", "benefice"],
    "magasinier": ["stock"],
    "livreur": ["stock"],
    "admin": ["installation"],
}

ROLE_LABEL = {"vendeur": "Vendeur", "caisse": "Caisse", "gerant": "Gérant", "admin": "Administrateur",
              "compta": "Comptable", "magasinier": "Magasinier", "livreur": "Livreur", "inconnu": "Utilisateur"}

# ------------------------------------------------------------------ suites possibles
# Générées par règles, jamais par le modèle : chaque suite est une action concrète permise au rôle connecté.
# {"label": texte du bouton, "message": envoyé tel quel, ou placé dans la saisie si "prefill" est vrai}.
from dlec_tools.agent import CASH_ROLES, MARGIN_ROLES  # noqa: E402

SELL_ROLES = {"vendeur", "gerant"}                        # créent devis et commandes
STOCK_ROLES = {"vendeur", "gerant", "magasinier", "livreur", "admin"}


def _ask(label, message):
    return {"label": label, "message": message}


def _fill(label, message):
    return {"label": label, "message": message, "prefill": True}


def _code(article):
    """« VEL-001 – Vélo enfant » → « VEL-001 »."""
    return str(article or "").split(" – ")[0].strip()


LOW = _ask("Articles en stock faible", "Quels articles sont en rupture ou en stock faible ?")
TODAY = _ask("Ventes du jour", "Combien on a vendu aujourd'hui ?")
BEST = _ask("Meilleures ventes du mois", "Qu'est-ce qui se vend le mieux ce mois-ci ?")
UNPAID = _ask("Factures à encaisser", "Quelles factures restent à encaisser ?")
CASHED = _ask("Encaissements du jour", "Combien on a encaissé aujourd'hui ?")
PROFIT = _ask("Bénéfice du mois", "Quel bénéfice ce mois-ci ?")
OUT_TODAY = _ask("Sorties du jour", "Qu'est-ce qui est sorti du stock aujourd'hui ?")

DEFAULT_SUGGEST = {
    "vendeur": [_fill("Nouvelle vente", "Nouvelle vente pour "), TODAY, LOW],
    "caisse": [UNPAID, CASHED],
    "compta": [UNPAID, CASHED],
    "gerant": [TODAY, PROFIT, UNPAID],
    "magasinier": [LOW, OUT_TODAY],
    "livreur": [LOW, OUT_TODAY],
    "admin": [_ask("État de l'installation", "Où en est l'installation ?")],
}


def _rules(role, tool, args, res):
    """Suites pour le dernier outil de lecture appelé, d'après son résultat."""
    sell, cash, stock = role in SELL_ROLES, role in CASH_ROLES, role in STOCK_ROLES
    out = []
    if tool == "stock_article" and res.get("article"):
        code = _code(res["article"])
        if sell and res.get("alerte") != "rupture":
            out.append(_fill(f"Vendre {code}", f"Nouvelle vente : 1 {code} pour le client "))
        out.append(_ask(f"Mouvements de {code}", f"Quels sont les mouvements de stock de {code} ce mois-ci ?"))
        out.append(LOW)
    elif tool == "rechercher_article" and (res.get("articles") or []):
        code = res["articles"][0].get("code")
        out.append(_ask(f"Stock de {code}", f"Quel est le stock de {code} ?"))
        if sell:
            out.append(_fill(f"Vendre {code}", f"Nouvelle vente : 1 {code} pour le client "))
    elif tool == "rechercher_client" and (res.get("clients") or []):
        name = res["clients"][0].get("nom")
        if sell:
            out.append(_fill(f"Nouvelle vente pour {name}", f"Nouvelle vente pour {name} : "))
        if cash:
            out.append(_ask(f"Factures de {name}", f"Quelles factures de {name} restent à encaisser ?"))
    elif tool == "articles_en_rupture":
        out += [OUT_TODAY] if stock else []
        out += [BEST] if role in ("gerant", "vendeur") else []
    elif tool == "mouvements_stock":
        out += [LOW]
        if args.get("produit"):
            out.insert(0, _ask(f"Stock de {args['produit']}", f"Quel est le stock de {args['produit']} ?"))
    elif tool == "ventes_du_jour":
        out += [UNPAID] if cash else []
        out += [BEST]
        out += [PROFIT] if role in MARGIN_ROLES else ([LOW] if stock else [])
    elif tool == "meilleures_ventes":
        top = (res.get("classement") or [{}])[0].get("article")
        if top and stock:
            out.append(_ask(f"Stock de {_code(top)}", f"Quel est le stock de {_code(top)} ?"))
        out += [PROFIT] if role in MARGIN_ROLES else [TODAY]
    elif tool == "marge_periode":
        out += [BEST, TODAY]
    elif tool == "factures_impayees":
        first = (res.get("factures") or [{}])[0].get("facture")
        if cash and first:
            out += [_ask(f"Encaisser {first} en espèces", f"Encaisse la facture {first} en espèces"),
                    _ask(f"Encaisser {first} par MTN MoMo", f"Encaisse la facture {first} par MTN MoMo")]
        out += [CASHED] if cash else [TODAY]
    elif tool == "etat_installation":
        out += [_ask("Simuler l'installation", "Simule l'installation complète"),
                _ask("Valider les inventaires", "Valide les inventaires de départ")]
    return out


def suggestions(role, results, cards):
    """2 ou 3 suites concrètes, sans appel au modèle. results = [(outil, arguments, résultat)] du tour.
    Après un aperçu ou une vente, la suite est portée par la carte elle-même (ses boutons)."""
    if any(c["type"] in ("confirmation", "suivi") for c in cards):
        return []
    out = []
    for tool, args, res in reversed(results):
        if isinstance(res, dict) and "erreur" not in res:
            out = _rules(role, tool, args or {}, res)
            if out:
                break
    if not out:
        out = list(DEFAULT_SUGGEST.get(role, []))
    seen, uniq = set(), []
    for s in out:
        if s["message"] not in seen:
            seen.add(s["message"])
            uniq.append(s)
    return uniq[:3]


# ------------------------------------------------------------------ commandes « / » de la zone de saisie
# Seulement celles que le rôle peut faire. (commande, libellé, texte placé dans la saisie)
COMMANDS = {
    "vente": ("Nouvelle vente", "Nouvelle vente pour ", SELL_ROLES),
    "stock": ("Stock d'un article", "Quel est le stock de ", STOCK_ROLES | {"caisse", "compta"}),
    "rupture": ("Articles en stock faible", "Quels articles sont en rupture ou en stock faible ?", STOCK_ROLES),
    "commande": ("Suivre une commande", "Où en est la commande DV", SELL_ROLES | CASH_ROLES),
    "encaisser": ("Encaisser une facture", "Encaisse la facture ", CASH_ROLES),
    "factures": ("Factures à encaisser", "Quelles factures restent à encaisser ?", CASH_ROLES),
    "ventes": ("Ventes du jour", "Combien on a vendu aujourd'hui ?", SELL_ROLES | CASH_ROLES),
    "benefice": ("Bénéfice du mois", "Quel bénéfice ce mois-ci ?", MARGIN_ROLES),
    "installation": ("État de l'installation", "Où en est l'installation ?", {"admin"}),
}


def commands(role):
    return [{"cmd": f"/{k}", "label": label, "text": text}
            for k, (label, text, roles) in COMMANDS.items() if role in roles]


def humanize_error(message, tool=None):
    """Erreur d'outil → (titre, texte, conseil). Le texte d'Axelor est gardé quand il est lisible ;
    une réponse brute (HTML, JSON, trace) est remplacée par une phrase simple."""
    msg = (message or "").strip()
    low = msg.lower()
    if "réservé" in low or "réservée" in low or "accès refusé" in low or "pas autoris" in low \
            or "not authorized" in low:
        role_hint = "la caisse" if "caisse" in low else ("le gérant" if "gérant" in low else None)
        return ("Action non autorisée pour votre rôle",
                msg if not msg.startswith("Axelor a refusé") else "Axelor refuse cette action pour votre compte.",
                f"Demandez à {role_hint} de le faire." if role_hint else
                "Demandez à la personne responsable de le faire.")
    if "introuvable" in low or "aucun" in low or "ne correspond" in low:
        return ("Introuvable", msg, "Vérifiez le numéro ou le nom, puis redemandez.")
    if "déjà" in low:
        return ("Déjà fait", msg, None)
    if re.search(r"<html|traceback|exception|http \d{3}|\{.*\}", msg, re.I | re.S) or len(msg) > 300:
        return ("Axelor n'a pas pu le faire",
                "Axelor a rencontré une erreur technique : l'action n'est peut-être pas passée.",
                "Vérifiez dans Axelor avant de recommencer ; si cela se répète, prévenez l'administrateur.")
    return ("Action impossible", msg, None)
