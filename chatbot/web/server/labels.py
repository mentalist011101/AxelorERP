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
    "creer_client": "Préparation de la fiche client",
    "creer_devis": "Recherche du client et calcul du devis",
    "confirmer_commande": "Confirmation de la commande",
    "reserver_articles": "Réservation du stock",
    "realiser_livraison": "Préparation de la livraison",
    "generer_facture": "Préparation de la facture",
    "valider_facture": "Validation de la facture",
    "enregistrer_paiement": "Préparation de l'encaissement",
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
    "preparer_societe": "Préparer la société",
    "definir_stock_initial": "Enregistrer le stock",
    "appliquer_etape": "Appliquer l'étape",
    "valider_inventaires": "Valider les inventaires",
}

# Raccourcis de la barre latérale et tuiles de l'accueil mobile : (libellé, icône, message envoyé, accent)
# Un message qui finit par une espace est seulement placé dans la zone de saisie, pour être complété.
SHORTCUTS = {
    "vendeur": [("Stock", "package", "Quels articles sont en rupture ou en stock faible ?", "violet"),
                ("Nouvelle vente", "shopping-cart", "Nouvelle vente pour ", "vert"),
                ("Ventes du jour", "chart-bar", "Combien on a vendu aujourd'hui ?", "orange")],
    "caisse": [("Factures à encaisser", "receipt", "Quelles factures restent à encaisser ?", "orange"),
               ("Encaisser", "money", "Encaisser la facture ", "vert")],
    "gerant": [("Ventes", "chart-bar", "Combien on a vendu aujourd'hui ?", "vert"),
               ("Stock", "package", "Quels articles sont en rupture ou en stock faible ?", "violet"),
               ("Bénéfice", "trend-up", "Quel bénéfice ce mois-ci ?", "orange")],
    "admin": [("État de l'installation", "list-checks", "Où en est l'installation ?", "violet"),
              ("Installer une société", "buildings", "Je veux installer une nouvelle société", "vert")],
}
SHORTCUTS["compta"] = SHORTCUTS["caisse"]
SHORTCUTS["magasinier"] = SHORTCUTS["livreur"] = [SHORTCUTS["vendeur"][0]]

ROLE_LABEL = {"vendeur": "Vendeur", "caisse": "Caisse", "gerant": "Gérant", "admin": "Administrateur",
              "compta": "Comptable", "magasinier": "Magasinier", "livreur": "Livreur", "inconnu": "Utilisateur"}

# Suggestions ↳ après une réponse, selon le dernier outil appelé (puis le rôle)
SUGGEST = {
    "ventes_du_jour": ["Quelles factures restent à encaisser ?", "Qu'est-ce qui se vend le mieux ce mois-ci ?",
                       "Quels articles sont en rupture ou en stock faible ?"],
    "marge_periode": ["Combien on a vendu aujourd'hui ?", "Qu'est-ce qui se vend le mieux ce mois-ci ?"],
    "meilleures_ventes": ["Quel est le stock de VEL-001 ?", "Combien on a vendu aujourd'hui ?"],
    "stock_article": ["Quels articles sont en rupture ou en stock faible ?",
                      "Qu'est-ce qui est sorti du stock aujourd'hui ?"],
    "articles_en_rupture": ["Qu'est-ce qui est sorti du stock aujourd'hui ?", "Combien on a vendu aujourd'hui ?"],
    "factures_impayees": ["Combien on a encaissé aujourd'hui ?"],
    "etat_installation": ["Simule l'installation complète", "Valide les inventaires de départ"],
}
DEFAULT_SUGGEST = {
    "vendeur": ["Combien on a vendu aujourd'hui ?", "Quels articles sont en rupture ou en stock faible ?"],
    "caisse": ["Quelles factures restent à encaisser ?", "Combien on a encaissé aujourd'hui ?"],
    "gerant": ["Quel bénéfice ce mois-ci ?", "Quelles factures restent à encaisser ?"],
    "admin": ["Où en est l'installation ?"],
}


def suggestions(role, tools_used, cards):
    """2 ou 3 questions de suite, sans appel au modèle. Après une vente, la suite vient de la carte de suivi."""
    if any(c["type"] in ("confirmation", "suivi") for c in cards):
        return []  # la carte porte déjà l'action suivante
    last = next((t for t in reversed(tools_used) if t in SUGGEST), None)
    out = list(SUGGEST.get(last) or DEFAULT_SUGGEST.get(role) or [])
    if role not in ("gerant", "admin"):
        out = [q for q in out if "bénéfice" not in q.lower()]
    if role in ("caisse", "compta"):
        out = [q for q in out if "sorti du stock" not in q]
    return out[:3]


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
