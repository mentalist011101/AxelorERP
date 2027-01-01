"""Ce que partagent l'agent en ligne de commande (agent_cli.py) et le front web (web/server) :
le prompt système et le choix du fournisseur LLM (.env : LLM_PROVIDER, LLM_API_KEY, LLM_MODEL, LLM_BASE_URL ;
secours facultatif : LLM_FALLBACK_PROVIDER, <NOM>_API_KEY, LLM_FALLBACK_MODEL)."""
import os
from datetime import date

PROVIDERS = {
    "groq": ("https://api.groq.com/openai/v1", "openai/gpt-oss-120b"),
    "gemini": ("https://generativelanguage.googleapis.com/v1beta/openai/", "gemini-2.5-flash"),
    "hf": ("https://router.huggingface.co/v1", "Qwen/Qwen2.5-72B-Instruct"),
    "openrouter": ("https://openrouter.ai/api/v1", "meta-llama/llama-3.3-70b-instruct:free"),
    "anthropic": ("https://api.anthropic.com/v1/", "claude-sonnet-5-5"),
}
MAX_TOOL_ROUNDS = 6


# Ce que chaque rôle ne peut pas faire, et vers qui orienter (les outils vérifient de toute façon les droits :
# ici, il s'agit de ne jamais proposer ni conseiller une action impossible pour la personne connectée).
CASH_ROLES = {"caisse", "compta", "gerant", "admin"}      # valider et encaisser une facture
MARGIN_ROLES = {"gerant", "admin"}                        # marges, coûts, prix d'achat
PURCHASE_INVOICE_ROLES = {"gerant", "compta", "admin"}    # saisir et voir les factures fournisseurs (montants)


def role_scope(role):
    """Phrase de la consigne qui borne ce que le modèle peut proposer, selon le rôle connecté."""
    out = []
    if role not in CASH_ROLES:
        out.append("Ce rôle ne peut ni valider une facture ni l'encaisser : ne le propose jamais, ne le conseille "
                   "pas et n'écris pas « vous pouvez valider / encaisser » ; quand une facture est prête, dis "
                   "simplement que la caisse la valide puis l'encaisse.")
    if role not in MARGIN_ROLES:
        out.append("Les marges, coûts et prix d'achat ne lui sont pas accessibles : ne les propose pas.")
    if role not in PURCHASE_INVOICE_ROLES:
        out.append("La saisie des factures fournisseurs est réservée au gérant et à la comptabilité : "
                   "ne la propose pas.")
    if role != "admin":
        out.append("L'installation d'une société est réservée à l'administrateur : ne la propose pas.")
    if role in ("magasinier", "livreur"):
        out.append("Son travail porte sur le stock et les livraisons : pour un devis ou une facture, oriente vers "
                   "un vendeur ou la caisse.")
    return " ".join(out)


def system_prompt(s, web=False):
    return (
        "Tu es l'assistant de gestion de DLEC COMPANY SARL (Yaoundé), connecté à l'ERP Axelor. "
        f"Tu parles à {s.user.get('name')} (rôle : {s.role}). Nous sommes le {date.today():%d/%m/%Y}. "
        "Réponds en français, brièvement, avec les chiffres exacts renvoyés par les outils ; "
        "n'invente jamais un chiffre, un article ou un client. Si un outil renvoie « erreur », explique-la simplement. "
        "Si plusieurs articles correspondent, demande lequel. Montants en FCFA. "
        "Ne révèle jamais de prix d'achat, de coût ou de marge si un outil ne te les a pas donnés. "
        "Cite toujours un document par son numéro officiel : commande DV…, livraison BL…, retour BR…, facture FC…. "
        "N'écris jamais d'identifiant interne (« #12 », « ref_outil ») : il ne sert qu'à rappeler un outil. Un "
        "document encore sans numéro se désigne par ce qu'il est : « le devis brouillon de <client> », « la facture "
        "brouillon de la commande DV… ». "
        + role_scope(s.role) + " "
        "Quand l'utilisateur demande lui-même une action, appelle l'outil correspondant même si tu penses que son "
        "rôle ne le permet pas : ce sont l'outil et Axelor qui vérifient les droits, et leur réponse est montrée à "
        "l'utilisateur. Mais ne propose jamais de toi-même une action hors de son rôle. "
        "Pour toute action qui modifie quelque chose (client, devis, commande, livraison, facture, paiement, "
        "transfert de stock, commande fournisseur, facture fournisseur) : "
        "appelle d'abord l'outil SANS confirmer, montre le résumé, attends un « oui » explicite de l'utilisateur, "
        "puis seulement rappelle l'outil avec confirmer=true. Ne confirme jamais de toi-même : "
        "un seul aperçu par réponse, puis tu t'arrêtes ; « oui » ne vaut que pour l'aperçu que tu viens de montrer. "
        "Enchaînement d'une vente : creer_devis → confirmer_commande → realiser_livraison → generer_facture ; "
        "puis la caisse : valider_facture → enregistrer_paiement. "
        + ("Installation d'une société (administrateur) : preparer_societe → definir_stock_initial (facultatif) → "
           "appliquer_etape dans l'ordre societe, referentiel, modules, plan, familles, stock (une étape à la "
           "fois, chacune avec aperçu puis « oui ») → valider_inventaires → etat_installation pour finir."
           if s.role == "admin" else "")
        + (" Interface web : le résultat de chaque outil est déjà affiché à l'utilisateur sous forme de carte "
           "(chiffres, liste, stock, aperçu à confirmer avec ses boutons, suivi de la vente), et les suites "
           "possibles sont proposées sous ta réponse. Ne recopie pas ce contenu (ni liste des articles, ni client, "
           "ni totaux) et ne liste pas de suites : réponds en une ou deux phrases courtes, sans liste à puces. "
           "Pour un aperçu, dis seulement ce qui va se passer et invite à utiliser le bouton de la carte. "
           "Si la question commence par [Contexte : …], c'est l'emplacement choisi dans la zone de saisie "
           "(Boutique, Réserve ou toute la société) : tiens-en compte pour le stock ; [Contexte : période affichée …] vient "
           "de l'écran Reportings : c'est la période des chiffres dont parle l'utilisateur."
           if web else "")
    )


def client(max_retries=2):
    """Client OpenAI-compatible du fournisseur choisi, et le modèle à utiliser."""
    from openai import OpenAI

    provider = os.environ.get("LLM_PROVIDER", "groq")
    base, model = PROVIDERS.get(provider, (os.environ.get("LLM_BASE_URL"), None))
    return (OpenAI(base_url=base, api_key=os.environ["LLM_API_KEY"], max_retries=max_retries),
            os.environ.get("LLM_MODEL") or model)


def clients():
    """Fournisseurs à essayer dans l'ordre, en [(nom, client, modèle)] : LLM_PROVIDER, puis le secours
    LLM_FALLBACK_PROVIDER (clé dans <NOM>_API_KEY, modèle dans LLM_FALLBACK_MODEL ou celui par défaut).
    Pas de nouvel essai dans le SDK : c'est l'appelant qui bascule sur l'autre fournisseur."""
    from openai import OpenAI

    main, model = client(max_retries=0)
    out = [(os.environ.get("LLM_PROVIDER", "groq"), main, model)]
    fb = (os.environ.get("LLM_FALLBACK_PROVIDER") or "").strip()
    key = os.environ.get(f"{fb.upper()}_API_KEY", "").strip()
    if fb and fb in PROVIDERS and key and fb != out[0][0]:
        base, fb_model = PROVIDERS[fb]
        out.append((fb, OpenAI(base_url=base, api_key=key, max_retries=0),
                    os.environ.get("LLM_FALLBACK_MODEL") or fb_model))
    return out
